import { Injectable } from '@nestjs/common'
import { addDaysKey, type DayKey, eachDayKey, startOfWeekKey } from '@repo/core'
import { ClockService } from '../common/clock/clock.service'
import { PrismaService } from '../common/prisma/prisma.service'
import { dayStartIn, todayFor } from '../common/utils/dates'
import { HabitsService } from '../lifestyle/habits/habits.service'

/** Number of days rendered by the activity heatmap. 26 weeks reads well at ~13px cells. */
const HEATMAP_DAYS = 182
/** Default window for the trend chart. */
const DEFAULT_RANGE_DAYS = 30
/** A "pomodoro" is any work session at least this long. */

interface DayBucket {
  date: DayKey
  tasksCompleted: number
  tasksCreated: number
  focusMinutes: number
  habitsCompleted: number
  notesTouched: number
}

function emptyBucket(date: DayKey): DayBucket {
  return {
    date,
    tasksCompleted: 0,
    tasksCreated: 0,
    focusMinutes: 0,
    habitsCompleted: 0,
    notesTouched: 0
  }
}

function pct(part: number, whole: number) {
  return whole > 0 ? Math.round((part / whole) * 100) : 0
}

function delta(current: number, previous: number) {
  if (previous === 0) return current === 0 ? 0 : 100
  return Math.round(((current - previous) / previous) * 100)
}

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
    private readonly habitsService: HabitsService
  ) {}

  // ── Public API ──────────────────────────────────────────────────────────────

  /** `clientToday` is the browser's date, so every "today" here matches what the user sees. */
  async getDashboardData(userId: string, rangeDays = DEFAULT_RANGE_DAYS, clientToday?: string) {
    const days = this.clampRange(rangeDays)
    const today = await this.clock.resolveToday(userId, clientToday)
    const tz = await this.clock.timezoneOf(userId)

    // The widest window any section needs: heatmap, or two range-lengths for deltas.
    const lookbackDay = addDaysKey(today, 1 - Math.max(HEATMAP_DAYS, days * 2))
    const lookbackStart = dayStartIn(tz, lookbackDay)
    const todayStart = dayStartIn(tz, today)
    const tomorrowStart = dayStartIn(tz, addDaysKey(today, 1))

    const [
      tasks,
      projects,
      notesCount,
      recentNotes,
      notesInWindow,
      habitLogs,
      focusSessions,
      events,
      watchlistGroups,
      unreadEmails,
      urgentEmails,
      recentUnreadEmails,
      habitDay
    ] = await Promise.all([
      this.prisma.task.findMany({
        where: { userId },
        select: { completedAt: true, createdAt: true, projectId: true }
      }),
      this.prisma.project.findMany({
        where: { userId, isInbox: false },
        orderBy: { updatedAt: 'desc' }
      }),
      this.prisma.note.count({ where: { userId, deletedAt: null, archivedAt: null } }),
      this.prisma.note.findMany({
        where: { userId, deletedAt: null, archivedAt: null },
        orderBy: { updatedAt: 'desc' },
        take: 5,
        select: { id: true, title: true, tags: true, updatedAt: true }
      }),
      this.prisma.note.findMany({
        where: { userId, updatedAt: { gte: lookbackStart } },
        select: { updatedAt: true }
      }),
      this.prisma.habitLog.findMany({
        where: { userId, date: { gte: lookbackDay } },
        select: { date: true, status: true }
      }),
      this.prisma.focusSession.findMany({
        where: { userId, startedAt: { gte: lookbackStart }, sessionType: 'work' },
        select: { startedAt: true, durationSeconds: true, completed: true }
      }),
      this.prisma.calendarEvent.findMany({
        where: {
          userId,
          // Due tasks sent to Google come back as events. They are already listed as tasks.
          isTask: false,
          OR: [
            { allDay: false, startTime: { gte: todayStart, lt: tomorrowStart } },
            // An all-day event is stored as midnight UTC of its day.
            { allDay: true, startTime: new Date(today) }
          ]
        },
        orderBy: { startTime: 'asc' },
        select: {
          id: true,
          title: true,
          startTime: true,
          endTime: true,
          allDay: true,
          color: true
        }
      }),
      this.prisma.watchlistItem.groupBy({
        by: ['status'],
        where: { userId },
        _count: { _all: true }
      }),
      this.prisma.emailCache.count({ where: { userId, isRead: false } }),
      this.prisma.emailCache.count({ where: { userId, isRead: false, urgency: 'urgent' } }),
      // Ordering by `urgency` in SQL would sort alphabetically, which buries
      // "urgent" under "normal" — take the newest unread and rank in memory.
      this.prisma.emailCache.findMany({
        where: { userId, isRead: false },
        orderBy: { date: 'desc' },
        take: 12,
        select: { id: true, subject: true, fromName: true, fromEmail: true, urgency: true }
      }),
      this.habitsService.day(userId, { today: clientToday })
    ])

    // ── Day buckets ───────────────────────────────────────────────────────────
    const buckets = this.buildBuckets(lookbackDay, today, tz, {
      tasks,
      notes: notesInWindow,
      habitLogs,
      focusSessions
    })

    // ── Focus ─────────────────────────────────────────────────────────────────
    const todaySessions = focusSessions.filter((s) => s.startedAt >= todayStart)
    const weekStart = dayStartIn(tz, startOfWeekKey(today))
    const weekSessions = focusSessions.filter((s) => s.startedAt >= weekStart)
    const focusSeconds = (list: typeof focusSessions) =>
      list.reduce((sum, s) => sum + (s.durationSeconds ?? 0), 0)

    const focus = {
      todayMinutes: Math.round(focusSeconds(todaySessions) / 60),
      completedToday: todaySessions.filter((s) => s.completed).length,
      weekMinutes: Math.round(focusSeconds(weekSessions) / 60),
      last7Days: buckets.slice(-7).map((b) => ({ date: b.date, minutes: b.focusMinutes }))
    }

    // ── Projects ──────────────────────────────────────────────────────────────
    const tasksByProject = new Map<string, { total: number; completed: number }>()
    for (const t of tasks) {
      const entry = tasksByProject.get(t.projectId) ?? { total: 0, completed: 0 }
      entry.total += 1
      if (t.completedAt) entry.completed += 1
      tasksByProject.set(t.projectId, entry)
    }

    const projectSummaries = projects
      .map((p) => {
        const counts = tasksByProject.get(p.id) ?? { total: 0, completed: 0 }
        return {
          id: p.id,
          name: p.name,
          color: p.color,
          tasksCount: counts.total,
          completedCount: counts.completed,
          openCount: counts.total - counts.completed,
          progress: pct(counts.completed, counts.total)
        }
      })
      .sort((a, b) => b.openCount - a.openCount)

    // ── Watchlist ─────────────────────────────────────────────────────────────
    const watchlistCounts = Object.fromEntries(
      watchlistGroups.map((g) => [g.status, g._count._all])
    ) as Record<string, number>
    const watchlist = {
      total: Object.values(watchlistCounts).reduce((a, b) => a + b, 0),
      wantToWatch: watchlistCounts.WANT_TO_WATCH ?? 0,
      watched: watchlistCounts.WATCHED ?? 0
    }

    // ── Series, trends, heatmap, streak ────────────────────────────────────────
    const series = buckets.slice(-days)
    const trends = this.buildTrends(buckets, days)
    const heatmap = this.buildHeatmap(buckets.slice(-HEATMAP_DAYS))
    const streak = this.buildStreak(buckets, today)

    return {
      range: { days, from: series[0]?.date ?? today, to: today },

      projects: projectSummaries,
      events,
      // Same feed and engine as the Habit Tracker's Today view, so both always agree.
      habits: {
        date: habitDay.date,
        dueToday: habitDay.summary.total,
        completedToday: habitDay.summary.done,
        items: habitDay.items
      },
      focus,
      notes: {
        total: notesCount,
        recent: recentNotes.map((n) => ({
          id: n.id,
          title: n.title,
          tags: n.tags,
          updatedAt: n.updatedAt.toISOString()
        }))
      },
      watchlist,
      emails: {
        unread: unreadEmails,
        urgent: urgentEmails,
        recent: [...recentUnreadEmails]
          .sort((a, b) => Number(b.urgency === 'urgent') - Number(a.urgency === 'urgent'))
          .slice(0, 4)
          .map((e) => ({
            id: e.id,
            subject: e.subject,
            from: e.fromName || e.fromEmail,
            urgency: e.urgency
          }))
      },
      series,
      trends,
      heatmap,
      streak
    }
  }

  /** Range-only slice, so the trend chart can switch windows without refetching everything. */
  async getActivity(userId: string, rangeDays = DEFAULT_RANGE_DAYS, clientToday?: string) {
    const days = this.clampRange(rangeDays)
    const today = await this.clock.resolveToday(userId, clientToday)
    const tz = await this.clock.timezoneOf(userId)
    const lookbackDay = addDaysKey(today, 1 - days * 2)
    const lookbackStart = dayStartIn(tz, lookbackDay)

    const [tasks, notes, habitLogs, focusSessions] = await Promise.all([
      this.prisma.task.findMany({
        where: {
          userId,
          OR: [{ completedAt: { gte: lookbackStart } }, { createdAt: { gte: lookbackStart } }]
        },
        select: { completedAt: true, createdAt: true }
      }),
      this.prisma.note.findMany({
        where: { userId, updatedAt: { gte: lookbackStart } },
        select: { updatedAt: true }
      }),
      this.prisma.habitLog.findMany({
        where: { userId, date: { gte: lookbackDay } },
        select: { date: true, status: true }
      }),
      this.prisma.focusSession.findMany({
        where: { userId, startedAt: { gte: lookbackStart }, sessionType: 'work' },
        select: { startedAt: true, durationSeconds: true }
      })
    ])

    const buckets = this.buildBuckets(lookbackDay, today, tz, {
      tasks,
      notes,
      habitLogs,
      focusSessions
    })

    return {
      range: { days, from: addDaysKey(today, 1 - days), to: today },
      series: buckets.slice(-days),
      trends: this.buildTrends(buckets, days)
    }
  }

  // ── Internals ───────────────────────────────────────────────────────────────

  private clampRange(days: number) {
    if (!Number.isFinite(days)) return DEFAULT_RANGE_DAYS
    return Math.min(Math.max(Math.trunc(days), 7), 90)
  }

  private buildBuckets(
    from: DayKey,
    to: DayKey,
    tz: string,
    data: {
      tasks: { completedAt?: Date | null; createdAt: Date }[]
      notes: { updatedAt: Date }[]
      habitLogs: { date: string; status: string }[]
      focusSessions: { startedAt: Date; durationSeconds?: number | null }[]
    }
  ): DayBucket[] {
    const map = new Map(eachDayKey(from, to).map((day) => [day, emptyBucket(day)]))
    const dayOf = (at: Date) => todayFor(tz, at)

    const bump = (key: DayKey, apply: (b: DayBucket) => void) => {
      const bucket = map.get(key)
      if (bucket) apply(bucket)
    }

    for (const t of data.tasks) {
      if (t.completedAt) bump(dayOf(t.completedAt), (b) => b.tasksCompleted++)
      bump(dayOf(t.createdAt), (b) => b.tasksCreated++)
    }
    for (const n of data.notes) {
      bump(dayOf(n.updatedAt), (b) => b.notesTouched++)
    }
    for (const l of data.habitLogs) {
      if (l.status === 'completed') bump(l.date, (b) => b.habitsCompleted++)
    }
    for (const s of data.focusSessions) {
      const minutes = Math.round((s.durationSeconds ?? 0) / 60)
      if (minutes > 0) bump(dayOf(s.startedAt), (b) => (b.focusMinutes += minutes))
    }

    return [...map.values()]
  }

  private buildTrends(buckets: DayBucket[], days: number) {
    const current = buckets.slice(-days)
    const previous = buckets.slice(-days * 2, -days)

    const sum = (list: DayBucket[], key: keyof Omit<DayBucket, 'date'>) =>
      list.reduce((acc, b) => acc + b[key], 0)

    const metric = (key: keyof Omit<DayBucket, 'date'>) => {
      const currentTotal = sum(current, key)
      const previousTotal = sum(previous, key)
      return {
        current: currentTotal,
        previous: previousTotal,
        deltaPercent: delta(currentTotal, previousTotal)
      }
    }

    return {
      tasksCompleted: metric('tasksCompleted'),
      focusMinutes: metric('focusMinutes'),
      habitsCompleted: metric('habitsCompleted'),
      notesTouched: metric('notesTouched')
    }
  }

  /** Combined activity per day, bucketed into 5 ordinal levels for the heatmap ramp. */
  private buildHeatmap(buckets: DayBucket[]) {
    const scored = buckets.map((b) => ({
      date: b.date,
      count:
        b.tasksCompleted + b.habitsCompleted + b.notesTouched + Math.round(b.focusMinutes / 25),
      breakdown: {
        tasks: b.tasksCompleted,
        habits: b.habitsCompleted,
        notes: b.notesTouched,
        focusMinutes: b.focusMinutes
      }
    }))

    const max = Math.max(...scored.map((d) => d.count), 0)
    return scored.map((d) => ({
      ...d,
      level: d.count === 0 || max === 0 ? 0 : Math.min(4, Math.ceil((d.count / max) * 4))
    }))
  }

  /** Consecutive days with any activity, ending today (or yesterday — today may still be young). */
  private buildStreak(buckets: DayBucket[], todayKey: DayKey) {
    const active = (b: DayBucket) =>
      b.tasksCompleted + b.habitsCompleted + b.notesTouched + b.focusMinutes > 0

    let current = 0
    for (let i = buckets.length - 1; i >= 0; i--) {
      const bucket = buckets[i]
      if (!bucket) break
      if (active(bucket)) {
        current++
      } else if (bucket.date !== todayKey) {
        break
      }
    }

    let best = 0
    let run = 0
    for (const b of buckets) {
      run = active(b) ? run + 1 : 0
      best = Math.max(best, run)
    }

    return { current, best: Math.max(best, current) }
  }
}
