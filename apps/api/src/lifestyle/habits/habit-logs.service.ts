import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import {
  addDaysKey,
  currentStreak,
  currentStreakDetail,
  type DayKey,
  deriveLogStatus,
  diffDaysKey,
  HABIT_LOG_RANGE_MAX_DAYS,
  type HabitSchedule,
  habitUnitsPerMinute,
  indexLogs,
  isDayKey,
  type LogIndex,
  maxDayKey,
  outcomeOn,
  type Streak,
  weeklyProgress
} from '@repo/core'
import { ClockService } from '../../common/clock/clock.service'
import { PrismaService } from '../../common/prisma/prisma.service'
import type { Habit, HabitLog, Prisma } from '../../generated/prisma/client'
import type { LogsQueryDto } from './dto/habit-queries.dto'
import type { UpsertLogDto } from './dto/upsert-log.dto'
import { toLogDto, toLogLike, toSchedule } from './habits.mapper'
import type { HabitLogDto, HabitLogResult } from './habits.types'

/**
 * How far back logs are loaded for "current streak" views. A streak that runs past the window
 * triggers a one-off full-history load for that habit (see `streakFor`).
 */
export const STREAK_WINDOW_DAYS = 400

export const LOG_SELECT = {
  habitId: true,
  date: true,
  status: true,
  value: true,
  note: true,
  updatedAt: true
} as const

export type LogRow = Pick<HabitLog, keyof typeof LOG_SELECT>

@Injectable()
export class HabitLogsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService
  ) {}

  /** Logs for `habitIds` in `[from, to]`, grouped by habit. */
  async loadByHabit(
    userId: string,
    habitIds: string[],
    from: DayKey,
    to: DayKey
  ): Promise<Map<string, LogRow[]>> {
    const byHabit = new Map<string, LogRow[]>()
    if (habitIds.length === 0) return byHabit
    const rows = await this.prisma.habitLog.findMany({
      where: { userId, habitId: { in: habitIds }, date: { gte: from, lte: to } },
      select: LOG_SELECT,
      orderBy: { date: 'asc' }
    })
    for (const row of rows) {
      const list = byHabit.get(row.habitId)
      if (list) list.push(row)
      else byHabit.set(row.habitId, [row])
    }
    return byHabit
  }

  /** Current streak from windowed logs, reloading the full history only when the window cut it short. */
  async streakFor(
    habitId: string,
    schedule: HabitSchedule,
    windowLogs: LogIndex,
    windowStart: DayKey,
    today: DayKey
  ): Promise<Streak> {
    const clamped = { ...schedule, startDate: maxDayKey(schedule.startDate, windowStart) }
    const detail = currentStreakDetail(clamped, windowLogs, today)
    if (!detail.reachedStart || schedule.startDate >= windowStart) {
      return { length: detail.length, unit: detail.unit }
    }
    const all = await this.prisma.habitLog.findMany({
      where: { habitId },
      select: { date: true, status: true, value: true }
    })
    return currentStreak(schedule, all.map(toLogLike), today)
  }

  async range(userId: string, q: LogsQueryDto): Promise<HabitLogDto[]> {
    if (q.from > q.to) throw new BadRequestException('from must be on or before to')
    if (diffDaysKey(q.to, q.from) > HABIT_LOG_RANGE_MAX_DAYS) {
      throw new BadRequestException(`A range may span at most ${HABIT_LOG_RANGE_MAX_DAYS} days`)
    }
    const rows = await this.prisma.habitLog.findMany({
      where: {
        userId,
        date: { gte: q.from, lte: q.to },
        ...(q.habitId ? { habitId: q.habitId } : {})
      },
      select: LOG_SELECT,
      orderBy: [{ date: 'asc' }]
    })
    return rows.map(toLogDto)
  }

  async upsert(
    userId: string,
    habitId: string,
    date: string,
    dto: UpsertLogDto,
    clientToday?: string
  ): Promise<HabitLogResult> {
    const habit = await this.ownedHabit(userId, habitId)
    await this.assertLoggable(userId, date)
    const schedule = await this.writeLog(this.prisma, habit, date, dto)
    return this.result(userId, habitId, schedule, date, clientToday)
  }

  private async writeLog(
    db: Prisma.TransactionClient,
    habit: Habit,
    date: string,
    input: UpsertLogDto | { increment: number }
  ) {
    const { id: habitId, userId } = habit
    let schedule = toSchedule(habit)

    const existing = await db.habitLog.findUnique({
      where: { habitId_date: { habitId, date } }
    })
    const dto: UpsertLogDto =
      'increment' in input
        ? { value: Math.round(((existing?.value ?? 0) + input.increment) * 100) / 100 }
        : input
    const hasStatus = dto.status !== undefined
    const hasValue = dto.value !== undefined && dto.value !== null

    if (!hasStatus && !hasValue) {
      if (!existing) throw new BadRequestException('Log a status or value before adding a note')
      if (dto.note !== undefined) {
        await db.habitLog.update({
          where: { id: existing.id },
          data: { note: dto.note?.trim() || null }
        })
      }
      return schedule
    }

    const numeric = habit.type === 'numeric'
    let value: number | null = numeric
      ? hasValue
        ? (dto.value as number)
        : (existing?.value ?? null)
      : null
    // "Mark done" on a numeric habit without a value fills the target, so progress reads as full.
    if (numeric && !hasValue && dto.status === 'completed') {
      value = Math.max(existing?.value ?? 0, habit.targetValue ?? 0) || null
    }
    const status = deriveLogStatus(schedule, { status: dto.status, value })

    // Logging before the start date moves the start back rather than silently vanishing.
    if (status && date < habit.startDate) {
      await db.habit.update({ where: { id: habit.id }, data: { startDate: date } })
      schedule = { ...schedule, startDate: date }
    }

    if (status === null) {
      if (existing) await db.habitLog.delete({ where: { id: existing.id } })
    } else {
      const note = dto.note !== undefined ? dto.note?.trim() || null : (existing?.note ?? null)
      await db.habitLog.upsert({
        where: { habitId_date: { habitId, date } },
        create: { habitId, userId, date, status, value, note },
        update: { status, value, note }
      })
    }
    return schedule
  }

  /** Counts a focus session towards a habit: minutes or hours add up, a yes/no habit is done. */
  async addFocusTime(
    tx: Prisma.TransactionClient,
    userId: string,
    habitId: string,
    date: DayKey,
    { minutes, completed }: { minutes: number; completed: boolean }
  ) {
    // Lock the parent even on the first day, when there is no log row to lock yet.
    const [habit] = await tx.$queryRaw<
      Habit[]
    >`SELECT * FROM habit WHERE id = ${habitId} AND "userId" = ${userId} FOR UPDATE`
    if (!habit) throw new NotFoundException('Habit not found')
    await this.assertLoggable(userId, date, tx)
    if (habit.type !== 'numeric') {
      if (completed) await this.writeLog(tx, habit, date, { status: 'completed' })
      return
    }
    const perMinute = habitUnitsPerMinute(habit.unit)
    if (!perMinute) return
    await this.writeLog(tx, habit, date, { increment: minutes * perMinute })
  }

  async remove(
    userId: string,
    habitId: string,
    date: string,
    clientToday?: string
  ): Promise<HabitLogResult> {
    const habit = await this.ownedHabit(userId, habitId)
    if (!isDayKey(date)) throw new BadRequestException('date must be YYYY-MM-DD')
    await this.prisma.habitLog.deleteMany({ where: { habitId, date } })
    return this.result(userId, habit.id, toSchedule(habit), date, clientToday)
  }

  /** The state a client needs to reconcile its optimistic update after a write. */
  private async result(
    userId: string,
    habitId: string,
    schedule: HabitSchedule,
    date: DayKey,
    clientToday?: string
  ): Promise<HabitLogResult> {
    const today = await this.clock.resolveToday(userId, clientToday)
    const windowStart = addDaysKey(today < date ? today : date, -STREAK_WINDOW_DAYS)
    const rows =
      (await this.loadByHabit(userId, [habitId], windowStart, maxDayKey(today, date))).get(
        habitId
      ) ?? []
    const idx = indexLogs(rows.map(toLogLike))
    const row = rows.find((r) => r.date === date)
    return {
      log: row ? toLogDto(row) : null,
      outcome: outcomeOn(schedule, idx, date, today),
      streak: await this.streakFor(habitId, schedule, idx, windowStart, today),
      weekly:
        schedule.frequencyType === 'times_per_week'
          ? weeklyProgress(schedule, idx, date, today)
          : null
    }
  }

  private async ownedHabit(userId: string, habitId: string) {
    const habit = await this.prisma.habit.findFirst({ where: { id: habitId, userId } })
    if (!habit) throw new NotFoundException('Habit not found')
    return habit
  }

  private async assertLoggable(userId: string, date: string, tx?: Prisma.TransactionClient) {
    if (!isDayKey(date)) throw new BadRequestException('date must be YYYY-MM-DD')
    const latest = await this.clock.latestLoggableDate(userId, tx)
    if (date > latest) throw new BadRequestException('Cannot log a future date')
  }
}
