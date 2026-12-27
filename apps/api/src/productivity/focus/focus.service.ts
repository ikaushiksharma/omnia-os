import { Injectable } from '@nestjs/common'
import { addDaysKey, eachDayKey } from '@repo/core'
import { ClockService } from '../../common/clock/clock.service'
import { PrismaService } from '../../common/prisma/prisma.service'
import { dayStartIn, todayFor } from '../../common/utils/dates'
import { HabitLogsService } from '../../lifestyle/habits/habit-logs.service'
import type { LogFocusDto } from './focus.dto'

@Injectable()
export class FocusService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
    private readonly habitLogs: HabitLogsService
  ) {}

  async logSession(userId: string, dto: LogFocusDto) {
    // The task or habit may have been deleted while the timer ran. The time still counts.
    const owned = (id: string) => ({ where: { id, userId }, select: { id: true } })
    const [task, habit] = await Promise.all([
      dto.taskId ? this.prisma.task.findFirst(owned(dto.taskId)) : null,
      dto.habitId ? this.prisma.habit.findFirst(owned(dto.habitId)) : null
    ])

    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.focusSession.createMany({
        data: [
          {
            id: dto.id,
            userId,
            taskId: task?.id,
            habitId: habit?.id,
            startedAt: new Date(dto.startedAt),
            endedAt: new Date(dto.endedAt),
            durationSeconds: dto.durationSeconds,
            completed: dto.completed
          }
        ],
        skipDuplicates: true
      })

      // Only the first save of a session may add to the habit.
      if (count === 1 && habit) {
        await this.habitLogs.addFocusTime(tx, userId, habit.id, dto.today, {
          minutes: Math.round(dto.durationSeconds / 60),
          completed: dto.completed
        })
      }
      return { saved: count === 1 }
    })
  }

  async getOverview(userId: string, clientToday?: string) {
    const today = await this.clock.resolveToday(userId, clientToday)
    const tz = await this.clock.timezoneOf(userId)
    const weekStart = addDaysKey(today, -6)

    const sessions = await this.prisma.focusSession.findMany({
      where: {
        userId,
        sessionType: 'work',
        durationSeconds: { gt: 0 },
        startedAt: { gte: dayStartIn(tz, weekStart) }
      },
      orderBy: { startedAt: 'desc' }
    })
    const [tasks, habits] = await Promise.all([
      this.prisma.task.findMany({
        where: { userId, id: { in: sessions.flatMap((s) => s.taskId ?? []) } },
        select: { id: true, title: true }
      }),
      this.prisma.habit.findMany({
        where: { userId, id: { in: sessions.flatMap((s) => s.habitId ?? []) } },
        select: { id: true, name: true }
      })
    ])
    const titles = new Map([
      ...tasks.map((t) => [t.id, t.title] as const),
      ...habits.map((h) => [h.id, h.name] as const)
    ])

    const week = new Map(eachDayKey(weekStart, today).map((date) => [date, 0]))
    const byTarget = new Map<string, number>()
    let completedToday = 0
    for (const s of sessions) {
      const day = todayFor(tz, s.startedAt)
      const seconds = s.durationSeconds ?? 0
      week.set(day, (week.get(day) ?? 0) + seconds)
      if (day === today && s.completed) completedToday++
      const target = s.taskId ?? s.habitId
      if (target && titles.has(target)) {
        byTarget.set(target, (byTarget.get(target) ?? 0) + seconds)
      }
    }

    return {
      today,
      todaySeconds: week.get(today) ?? 0,
      completedToday,
      week: [...week].map(([date, seconds]) => ({ date, seconds })),
      sessions: sessions.slice(0, 20).map((s) => ({
        id: s.id,
        startedAt: s.startedAt.toISOString(),
        durationSeconds: s.durationSeconds ?? 0,
        completed: s.completed,
        title: titles.get(s.taskId ?? s.habitId ?? '') ?? null
      })),
      byTarget: [...byTarget]
        .map(([id, seconds]) => ({ id, title: titles.get(id) ?? '', seconds }))
        .sort((a, b) => b.seconds - a.seconds)
        .slice(0, 6)
    }
  }
}
