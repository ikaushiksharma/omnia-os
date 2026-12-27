import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import {
  addDaysKey,
  calendarOutcomes,
  completionRate,
  diffDaysKey,
  eachDayKey,
  endOfMonthKey,
  HABIT_LOG_RANGE_MAX_DAYS,
  type HabitFrequency,
  type HabitPause,
  type HabitType,
  indexLogs,
  isDueOn,
  isListedOn,
  maxDayKey,
  needsAttention,
  outcomeOn,
  resumedPauses,
  startOfMonthKey,
  summarize,
  weekdayOf,
  weeklyProgress
} from '@repo/core'
import { ClockService } from '../../common/clock/clock.service'
import { PrismaService } from '../../common/prisma/prisma.service'
import { Prisma } from '../../generated/prisma/client'
import type { CreateHabitDto } from './dto/create-habit.dto'
import type { DayQueryDto, RangeQueryDto } from './dto/habit-queries.dto'
import type { PauseHabitsDto } from './dto/pause-habits.dto'
import type { UpdateHabitDto } from './dto/update-habit.dto'
import { HabitLogsService, LOG_SELECT, STREAK_WINDOW_DAYS } from './habit-logs.service'
import { HabitRemindersService } from './habit-reminders.service'
import {
  type HabitRow,
  parseFrequencyValues,
  toHabitDto,
  toLogDto,
  toLogLike,
  toSchedule
} from './habits.mapper'
import type { HabitDayItem, HabitDayResponse, HabitDto, HabitStatsResponse } from './habits.types'

const INCLUDE = { notificationSettings: true } as const
const ORDER = [
  { position: 'asc' },
  { createdAt: 'asc' }
] satisfies Prisma.HabitOrderByWithRelationInput[]

interface ScheduleFields {
  type: HabitType
  targetValue?: number | null
  unit?: string | null
  stepValue?: number | null
  frequencyType: HabitFrequency
  frequencyValues?: unknown
}

/**
 * Validates the fields that depend on each other (type ↔ target, frequency ↔ values) against
 * the *merged* habit, and clears the ones that don't apply.
 */
function normalizeSchedule(f: ScheduleFields) {
  const numeric = f.type === 'numeric'
  if (numeric && !(typeof f.targetValue === 'number' && f.targetValue > 0)) {
    throw new BadRequestException('Numeric habits need a positive targetValue')
  }
  const raw = parseFrequencyValues(f.frequencyValues)
  let frequencyValues: number[] | number | typeof Prisma.DbNull = Prisma.DbNull
  if (f.frequencyType === 'specific_days') {
    const days = [...new Set(Array.isArray(raw) ? raw : [])].sort((a, b) => a - b)
    if (days.length === 0) throw new BadRequestException('Pick at least one weekday')
    frequencyValues = days
  } else if (f.frequencyType === 'times_per_week') {
    const n = typeof raw === 'number' ? raw : Array.isArray(raw) && raw.length === 1 ? raw[0] : NaN
    if (!Number.isInteger(n) || n < 1 || n > 7) {
      throw new BadRequestException('times_per_week needs a count from 1 to 7')
    }
    frequencyValues = n as number
  }
  return {
    targetValue: numeric ? (f.targetValue as number) : null,
    unit: numeric ? f.unit?.trim() || null : null,
    stepValue: numeric ? (f.stepValue ?? 1) : null,
    frequencyValues
  }
}

function defined<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as Partial<T>
}

@Injectable()
export class HabitsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
    private readonly logs: HabitLogsService,
    private readonly reminders: HabitRemindersService
  ) {}

  // ── CRUD ─────────────────────────────────────────────────────────────────────

  async list(userId: string, includeArchived = false): Promise<HabitDto[]> {
    const rows = await this.prisma.habit.findMany({
      where: { userId, ...(includeArchived ? {} : { archivedAt: null }) },
      orderBy: ORDER,
      include: INCLUDE
    })
    return rows.map(toHabitDto)
  }

  async findOne(userId: string, id: string): Promise<HabitDto> {
    return toHabitDto(await this.owned(userId, id))
  }

  async create(userId: string, dto: CreateHabitDto): Promise<HabitDto> {
    const name = dto.name.trim()
    if (!name) throw new BadRequestException('name must not be empty')
    const today = await this.clock.todayOf(userId)
    if (dto.startDate && diffDaysKey(dto.startDate, today) > 365) {
      throw new BadRequestException('startDate is too far in the future')
    }
    const schedule = normalizeSchedule(dto)
    const { _max } = await this.prisma.habit.aggregate({
      where: { userId },
      _max: { position: true }
    })

    const habit = await this.prisma.$transaction(async (tx) => {
      const created = await tx.habit.create({
        data: {
          userId,
          name,
          description: dto.description?.trim() || null,
          icon: dto.icon || null,
          color: dto.color || null,
          type: dto.type,
          ...schedule,
          frequencyType: dto.frequencyType,
          timeOfDay: dto.timeOfDay ?? 'anytime',
          startDate: dto.startDate ?? today,
          position: (_max.position ?? -1) + 1,
          presetKey: dto.presetKey || null,
          category: dto.category?.trim() || null
        }
      })
      if (dto.reminder) await this.reminders.upsert(userId, created.id, dto.reminder, tx)
      return tx.habit.findUniqueOrThrow({ where: { id: created.id }, include: INCLUDE })
    })
    return toHabitDto(habit)
  }

  async update(userId: string, id: string, dto: UpdateHabitDto): Promise<HabitDto> {
    const existing = await this.owned(userId, id)
    const patch = defined(dto)
    if (patch.name !== undefined && !patch.name.trim()) {
      throw new BadRequestException('name must not be empty')
    }
    const merged = {
      type: patch.type ?? existing.type,
      targetValue: 'targetValue' in patch ? patch.targetValue : existing.targetValue,
      unit: 'unit' in patch ? patch.unit : existing.unit,
      stepValue: 'stepValue' in patch ? patch.stepValue : existing.stepValue,
      frequencyType: patch.frequencyType ?? existing.frequencyType,
      frequencyValues: 'frequencyValues' in patch ? patch.frequencyValues : existing.frequencyValues
    }
    const schedule = normalizeSchedule(merged)

    const habit = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.habit.update({
        where: { id },
        data: {
          ...(patch.name !== undefined && { name: patch.name.trim() }),
          ...('description' in patch && { description: patch.description?.trim() || null }),
          ...('icon' in patch && { icon: patch.icon || null }),
          ...('color' in patch && { color: patch.color || null }),
          ...(patch.timeOfDay && { timeOfDay: patch.timeOfDay }),
          ...(patch.startDate && { startDate: patch.startDate }),
          ...('category' in patch && { category: patch.category?.trim() || null }),
          ...('presetKey' in patch && { presetKey: patch.presetKey || null }),
          type: merged.type,
          frequencyType: merged.frequencyType,
          ...schedule
        },
        include: INCLUDE
      })
      await this.reconcileLogStatuses(tx, existing, updated)
      if (dto.reminder === null) await this.reminders.remove(userId, id, tx)
      else if (dto.reminder) await this.reminders.upsert(userId, id, dto.reminder, tx)
      return tx.habit.findUniqueOrThrow({ where: { id }, include: INCLUDE })
    })
    return toHabitDto(habit)
  }

  async archive(userId: string, id: string, archived: boolean): Promise<HabitDto> {
    await this.owned(userId, id)
    const habit = await this.prisma.habit.update({
      where: { id },
      data: { archivedAt: archived ? new Date() : null },
      include: INCLUDE
    })
    return toHabitDto(habit)
  }

  /** Permanently deletes the habit and its whole history. The UI offers archiving first. */
  async remove(userId: string, id: string): Promise<{ id: string }> {
    const { count } = await this.prisma.habit.deleteMany({ where: { id, userId } })
    if (count === 0) throw new NotFoundException('Habit not found')
    return { id }
  }

  async reorder(userId: string, ids: string[]): Promise<HabitDto[]> {
    const unique = [...new Set(ids)]
    const owned = await this.prisma.habit.count({ where: { userId, id: { in: unique } } })
    if (owned !== unique.length) throw new NotFoundException('One or more habits not found')
    await this.prisma.$transaction(
      unique.map((id, position) => this.prisma.habit.update({ where: { id }, data: { position } }))
    )
    return this.list(userId)
  }

  /** Pauses habits for a while. Their streaks wait, and they leave the daily list. */
  pause(userId: string, { ids, from, to }: PauseHabitsDto) {
    if (to && to < from) throw new BadRequestException('The break ends before it starts')
    return this.changePauses(userId, ids, (pauses) => [...pauses, { from, to: to ?? null }])
  }

  async resume(userId: string, ids: string[]) {
    const today = await this.clock.todayOf(userId)
    return this.changePauses(userId, ids, (pauses) => resumedPauses(pauses, today))
  }

  private async changePauses(
    userId: string,
    ids: string[],
    change: (pauses: HabitPause[]) => HabitPause[]
  ): Promise<HabitDto[]> {
    const habits = await this.prisma.habit.findMany({ where: { userId, id: { in: ids } } })
    await this.prisma.$transaction(
      habits.map((h) =>
        this.prisma.habit.update({
          where: { id: h.id },
          data: {
            pauses: change(toSchedule(h).pauses ?? []) as unknown as Prisma.InputJsonValue
          }
        })
      )
    )
    return this.list(userId)
  }

  // ── Reads built on the engine ───────────────────────────────────────────────

  /**
   * The habits listed on `date` with their log, outcome, current streak and weekly progress —
   * the feed behind the Today view and the dashboard card.
   */
  async day(userId: string, q: DayQueryDto): Promise<HabitDayResponse> {
    const today = await this.clock.resolveToday(userId, q.today)
    const date = q.date && q.date <= today ? q.date : today
    const habits = await this.prisma.habit.findMany({
      where: { userId, archivedAt: null, startDate: { lte: date } },
      orderBy: ORDER,
      include: INCLUDE
    })
    const windowStart = addDaysKey(date, -STREAK_WINDOW_DAYS)
    const logsByHabit = await this.logs.loadByHabit(
      userId,
      habits.map((h) => h.id),
      windowStart,
      today
    )

    const items: HabitDayItem[] = []
    for (const h of habits) {
      const schedule = toSchedule(h)
      const rows = logsByHabit.get(h.id) ?? []
      const idx = indexLogs(rows.map(toLogLike))
      if (!isListedOn(schedule, idx, date)) continue
      const row = rows.find((r) => r.date === date)
      items.push({
        habit: toHabitDto(h),
        log: row ? toLogDto(row) : null,
        outcome: outcomeOn(schedule, idx, date, today),
        streak: await this.logs.streakFor(h.id, schedule, idx, windowStart, today),
        weekly:
          schedule.frequencyType === 'times_per_week'
            ? weeklyProgress(schedule, idx, date, today)
            : null,
        needsAttention: date === today && needsAttention(schedule, idx, today)
      })
    }

    const counted = items.filter((i) => i.outcome !== 'skipped')
    const done = counted.filter(
      (i) => i.outcome === 'completed' || i.weekly?.state === 'met'
    ).length
    return {
      date,
      today,
      items,
      summary: {
        total: counted.length,
        done,
        remaining: items.filter((i) => i.needsAttention).length
      }
    }
  }

  async stats(userId: string, id: string, q: RangeQueryDto): Promise<HabitStatsResponse> {
    const today = await this.clock.resolveToday(userId, q.today)
    const habit = await this.owned(userId, id)
    const from = q.from ?? startOfMonthKey(today)
    const to = q.to ?? endOfMonthKey(today)
    if (from > to || diffDaysKey(to, from) > HABIT_LOG_RANGE_MAX_DAYS) {
      throw new BadRequestException('Invalid range')
    }
    const rows = await this.prisma.habitLog.findMany({
      where: { habitId: id },
      select: LOG_SELECT,
      orderBy: { date: 'asc' }
    })
    const schedule = toSchedule(habit)
    const idx = indexLogs(rows.map(toLogLike))

    // Completion by weekday over the last ~13 weeks: "you tend to miss Fridays".
    const weekdays = Array.from({ length: 7 }, (_, weekday) => ({ weekday, completed: 0, due: 0 }))
    for (const d of eachDayKey(maxDayKey(schedule.startDate, addDaysKey(today, -90)), today)) {
      if (!isDueOn(schedule, d)) continue
      const outcome = outcomeOn(schedule, idx, d, today)
      const slot = weekdays[weekdayOf(d)]!
      if (outcome === 'completed') {
        slot.completed++
        slot.due++
      } else if (outcome === 'missed' || (outcome === 'partial' && d !== today)) {
        slot.due++
      }
    }

    return {
      habit: toHabitDto(habit),
      today,
      stats: summarize(schedule, idx, today),
      from,
      to,
      outcomes: calendarOutcomes(schedule, idx, from, to, today),
      weekdays: weekdays.map((w) => ({ ...w, rate: w.due ? w.completed / w.due : null })),
      journal: rows
        .filter((r) => r.note)
        .reverse()
        .slice(0, 30)
        .map(toLogDto)
    }
  }

  /** Per-habit completion over `[from, to]` for summaries (weekly digest). */
  async periodRates(userId: string, from: string, to: string, today: string) {
    const habits = await this.prisma.habit.findMany({
      where: { userId, archivedAt: null, startDate: { lte: to } },
      orderBy: ORDER
    })
    const logsByHabit = await this.logs.loadByHabit(
      userId,
      habits.map((h) => h.id),
      addDaysKey(from, -7),
      to
    )
    return habits
      .map((h) => {
        const idx = indexLogs((logsByHabit.get(h.id) ?? []).map(toLogLike))
        return {
          habitId: h.id,
          name: h.name,
          icon: h.icon,
          ...completionRate(toSchedule(h), idx, from, to, today)
        }
      })
      .filter((r) => r.due > 0)
  }

  // ── Internals ───────────────────────────────────────────────────────────────

  private async owned(userId: string, id: string): Promise<HabitRow> {
    const habit = await this.prisma.habit.findFirst({ where: { id, userId }, include: INCLUDE })
    if (!habit) throw new NotFoundException('Habit not found')
    return habit
  }

  /**
   * Stored statuses must agree with the habit's current definition: switching to boolean drops
   * in-progress numeric rows; switching to numeric or changing the target re-derives
   * completed/partial from each row's value.
   */
  private async reconcileLogStatuses(
    tx: Prisma.TransactionClient,
    before: HabitRow,
    after: HabitRow
  ) {
    if (after.type === 'boolean' && before.type === 'numeric') {
      await tx.habitLog.deleteMany({ where: { habitId: after.id, status: 'partial' } })
      await tx.habitLog.updateMany({ where: { habitId: after.id }, data: { value: null } })
      return
    }
    if (after.type !== 'numeric' || after.targetValue == null) return
    if (before.type === 'boolean') {
      await tx.habitLog.updateMany({
        where: { habitId: after.id, status: 'completed' },
        data: { value: after.targetValue }
      })
      return
    }
    if (before.targetValue === after.targetValue) return
    const counted: Prisma.HabitLogWhereInput = {
      habitId: after.id,
      status: { in: ['completed', 'partial'] }
    }
    await tx.habitLog.updateMany({
      where: { ...counted, value: { gte: after.targetValue } },
      data: { status: 'completed' }
    })
    await tx.habitLog.updateMany({
      where: { ...counted, value: { lt: after.targetValue } },
      data: { status: 'partial' }
    })
  }
}
