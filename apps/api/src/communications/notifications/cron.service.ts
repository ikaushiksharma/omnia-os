import { Injectable, Logger } from '@nestjs/common'
import { Cron, CronExpression } from '@nestjs/schedule'
import {
  type DayKey,
  indexLogs,
  isListedOn,
  needsAttention,
  startOfWeekKey,
  weekdayOf
} from '@repo/core'
import { PrismaService } from '../../common/prisma/prisma.service'
import { isDueAt, resolveTimeZone, todayFor } from '../../common/utils/dates'
import { BriefingService } from '../../dashboard/briefing.service'
import { toLogLike, toSchedule } from '../../lifestyle/habits/habits.mapper'
import { NotesService } from '../../productivity/notes/notes.service'
import { DigestService } from '../email/digest.service'
import { NotificationsService, type PushPayload } from './notifications.service'

const BRIEFING_HOUR = '07:00'
const DIGEST_HOUR = '20:00'
const DIGEST_WEEKDAY = 0 // Sunday
const HABIT_URL = '/lifestyle/habit-tracker'

interface OpenHabit {
  id: string
  name: string
  icon: string | null
}

/**
 * Everything time-based runs hourly and is matched against each user's *local* hour, so a
 * 20:00 reminder fires at 20:00 wherever the user is. A run can come late, or twice, so the day
 * something was sent is saved with it. On serverless (Vercel) the @Cron
 * decorators never run; `/communications/notifications/cron/hourly` drives the same code.
 */
@Injectable()
export class CronService {
  private readonly logger = new Logger(CronService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly briefingService: BriefingService,
    private readonly digestService: DigestService,
    private readonly notes: NotesService
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  async handleHourly(now = new Date()) {
    const results = await Promise.allSettled([
      this.handleReminders(now),
      this.handleDailyBriefing(now),
      this.handleWeeklyDigest(now),
      // Notes in the trash for 30 days are deleted for good.
      this.notes.purgeExpiredTrash(now)
    ])
    for (const r of results) {
      if (r.status === 'rejected') this.logger.error('Hourly job failed', r.reason)
    }
  }

  async handleReminders(now = new Date()): Promise<{ users: number; sent: number }> {
    const settings = await this.prisma.notificationSettings.findMany({
      where: {
        isEnabled: true,
        user: { pushSubscriptions: { some: {} } },
        OR: [{ habitId: null }, { habit: { archivedAt: null } }]
      },
      select: {
        id: true,
        userId: true,
        habitId: true,
        reminderTime: true,
        lastSentOn: true,
        user: { select: { timezone: true } }
      }
    })

    const dueByUser = new Map<string, typeof settings>()
    for (const s of settings) {
      if (!isDueAt(s.reminderTime, s.user.timezone, now)) continue
      if (s.lastSentOn === todayFor(s.user.timezone, now)) continue
      const list = dueByUser.get(s.userId)
      if (list) list.push(s)
      else dueByUser.set(s.userId, [s])
    }

    let sent = 0
    for (const [userId, userSettings] of dueByUser) {
      try {
        const today = todayFor(userSettings[0]!.user.timezone, now)
        const open = await this.openHabits(userId, today)
        for (const setting of userSettings) {
          const payload = setting.habitId
            ? this.habitReminder(
                open.find((h) => h.id === setting.habitId),
                today
              )
            : this.summaryReminder(open, today)
          if (payload) sent += await this.notifications.sendToUser(userId, payload)
        }
        await this.prisma.notificationSettings.updateMany({
          where: { id: { in: userSettings.map((s) => s.id) } },
          data: { lastSentOn: today }
        })
      } catch (err) {
        this.logger.error(`Reminders failed for user ${userId}`, err)
      }
    }
    return { users: dueByUser.size, sent }
  }

  async handleDailyBriefing(now = new Date()) {
    const users = await this.prisma.user.findMany({
      where: { pushSubscriptions: { some: {} } },
      select: { id: true, timezone: true }
    })
    for (const user of users) {
      if (!isDueAt(BRIEFING_HOUR, user.timezone, now)) continue
      await this.sendOnce(user.id, 'lastBriefingOn', todayFor(user.timezone, now), async () => {
        const briefing = await this.briefingService.getBriefing(user.id)
        await this.notifications.sendToUser(user.id, {
          title: briefing.greeting,
          body: briefing.summary,
          tag: 'briefing',
          data: { url: '/' }
        })
      })
    }
  }

  async handleWeeklyDigest(now = new Date()) {
    const users = await this.prisma.user.findMany({ select: { id: true, timezone: true } })
    for (const user of users) {
      const today = todayFor(user.timezone, now)
      if (weekdayOf(today) !== DIGEST_WEEKDAY || !isDueAt(DIGEST_HOUR, user.timezone, now)) {
        continue
      }
      await this.sendOnce(user.id, 'lastDigestOn', today, () =>
        this.digestService.sendDigest(user.id, resolveTimeZone(user.timezone))
      )
    }
  }

  /** Saves the day before sending, so two runs at once can't both send. A failure undoes it. */
  private async sendOnce(
    id: string,
    field: 'lastBriefingOn' | 'lastDigestOn',
    today: DayKey,
    send: () => Promise<unknown>
  ) {
    try {
      const { count } = await this.prisma.user.updateMany({
        where: { id, OR: [{ [field]: null }, { [field]: { not: today } }] },
        data: { [field]: today }
      })
      if (count === 0) return
      try {
        await send()
      } catch (err) {
        await this.prisma.user.update({ where: { id }, data: { [field]: null } })
        throw err
      }
    } catch (err) {
      this.logger.error(`${field} failed for user ${id}`, err)
    }
  }

  /** Active habits that still want doing today: scheduled, not done/skipped, week not yet met. */
  private async openHabits(userId: string, today: DayKey): Promise<OpenHabit[]> {
    const habits = await this.prisma.habit.findMany({
      where: { userId, archivedAt: null, startDate: { lte: today } },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
      include: {
        // The current week is all `needsAttention` looks at (times-per-week targets).
        logs: {
          where: { date: { gte: startOfWeekKey(today), lte: today } },
          select: { date: true, status: true, value: true }
        }
      }
    })
    return habits
      .filter((h) => {
        const schedule = toSchedule(h)
        const idx = indexLogs(h.logs.map(toLogLike))
        return isListedOn(schedule, idx, today) && needsAttention(schedule, idx, today)
      })
      .map((h) => ({ id: h.id, name: h.name, icon: h.icon }))
  }

  private summaryReminder(open: OpenHabit[], today: DayKey): PushPayload | null {
    if (open.length === 0) return null
    const label = (h: OpenHabit) => (h.icon ? `${h.icon} ${h.name}` : h.name)
    if (open.length === 1) {
      const habit = open[0]!
      return {
        title: 'One habit left today',
        body: label(habit),
        tag: `habits-${today}`,
        actions: [
          { action: 'done', title: 'Mark done' },
          { action: 'open', title: 'Open' }
        ],
        data: { url: HABIT_URL, habitId: habit.id, date: today }
      }
    }
    const names = open.slice(0, 3).map(label).join(', ')
    return {
      title: `${open.length} habits left today`,
      body: open.length > 3 ? `${names} and ${open.length - 3} more` : names,
      tag: `habits-${today}`,
      data: { url: HABIT_URL, date: today }
    }
  }

  private habitReminder(habit: OpenHabit | undefined, today: DayKey): PushPayload | null {
    // Already done, skipped or not scheduled today — stay quiet.
    if (!habit) return null
    return {
      title: habit.icon ? `${habit.icon} ${habit.name}` : habit.name,
      body: 'Time for this habit — keep your streak going.',
      tag: `habit-${habit.id}-${today}`,
      actions: [
        { action: 'done', title: 'Mark done' },
        { action: 'open', title: 'Open' }
      ],
      data: { url: `${HABIT_URL}/${habit.id}`, habitId: habit.id, date: today }
    }
  }
}
