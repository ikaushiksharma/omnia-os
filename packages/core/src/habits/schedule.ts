import { type DayKey, eachDayKey, weekdayOf } from '../dates/day-key'
import type { HabitLogStatus, UserLogStatus } from './constants'
import { isPausedOn } from './pause'
import type { DayOutcome, HabitLogLike, HabitSchedule } from './types'

export type LogIndex = ReadonlyMap<DayKey, HabitLogLike>
export type LogsInput = readonly HabitLogLike[] | LogIndex

export function indexLogs(logs: readonly HabitLogLike[]): Map<DayKey, HabitLogLike> {
  const map = new Map<DayKey, HabitLogLike>()
  for (const log of logs) map.set(log.date, log)
  return map
}

/** Accepts either shape so callers that already indexed don't pay for it twice. */
export function toLogIndex(logs: LogsInput): LogIndex {
  return logs instanceof Map ? logs : indexLogs(logs as readonly HabitLogLike[])
}

const ALL_WEEKDAYS = [0, 1, 2, 3, 4, 5, 6]

/** The weekdays a habit is scheduled on (every day unless `specific_days`). */
export function scheduledWeekdays(habit: HabitSchedule): number[] {
  if (habit.frequencyType !== 'specific_days') return ALL_WEEKDAYS
  const raw = Array.isArray(habit.frequencyValues) ? habit.frequencyValues : []
  return [...new Set(raw.filter((n) => Number.isInteger(n) && n >= 0 && n <= 6))].sort()
}

/** The weekly target of a `times_per_week` habit, clamped to 1–7. */
export function timesPerWeek(habit: HabitSchedule): number {
  if (habit.frequencyType !== 'times_per_week') return 7
  const v = habit.frequencyValues
  const n = typeof v === 'number' ? v : Array.isArray(v) && v.length === 1 ? v[0] : 1
  return Math.min(7, Math.max(1, Math.round(n ?? 1)))
}

/**
 * Whether the habit can be done on `date`. For `times_per_week` every day is eligible — the
 * weekly count is what matters, see `weeklyProgress`.
 */
export function isDueOn(habit: HabitSchedule, date: DayKey): boolean {
  if (date < habit.startDate || isPausedOn(habit, date)) return false
  if (habit.frequencyType === 'specific_days') {
    return scheduledWeekdays(habit).includes(weekdayOf(date))
  }
  return true
}

/** Whether a log counts as done. Numeric habits need `value >= target`, whatever the row says. */
export function isSatisfied(habit: HabitSchedule, log: HabitLogLike | undefined): boolean {
  if (!log) return false
  if (log.status !== 'completed' && log.status !== 'partial') return false
  if (habit.type === 'boolean') return log.status === 'completed'
  if (log.value == null) return log.status === 'completed'
  const target = habit.targetValue
  return target == null || target <= 0 ? log.value > 0 : log.value >= target
}

/**
 * The status to store for a write. `null` means "no log" — e.g. a numeric habit stepped back
 * to 0 — and the caller should delete the row instead of writing one.
 */
export function deriveLogStatus(
  habit: HabitSchedule,
  input: { status?: UserLogStatus; value?: number | null }
): HabitLogStatus | null {
  if (input.status === 'skipped' || input.status === 'missed') return input.status
  if (habit.type === 'boolean') return 'completed'
  const value = input.value
  if (value == null) return input.status === 'completed' ? 'completed' : null
  if (value <= 0) return null
  return isSatisfied(habit, { date: habit.startDate, status: 'completed', value })
    ? 'completed'
    : 'partial'
}

/**
 * What `date` means for the habit. A logged row always wins over the schedule, so a bonus
 * completion on an unscheduled day still shows as completed.
 */
export function outcomeOn(
  habit: HabitSchedule,
  logs: LogIndex,
  date: DayKey,
  today: DayKey
): DayOutcome {
  if (date > today) return 'future'
  if (date < habit.startDate) return 'before_start'
  const log = logs.get(date)
  if (log) {
    if (log.status === 'skipped') return 'skipped'
    if (log.status === 'missed') return 'missed'
    return isSatisfied(habit, log) ? 'completed' : 'partial'
  }
  if (!isDueOn(habit, date)) return 'not_due'
  if (date === today) return 'pending'
  // A times-per-week habit has no single day it must be done on; only the week can fail.
  if (habit.frequencyType === 'times_per_week') return 'not_due'
  return 'missed'
}

export function calendarOutcomes(
  habit: HabitSchedule,
  logs: LogsInput,
  from: DayKey,
  to: DayKey,
  today: DayKey
): Record<DayKey, DayOutcome> {
  const idx = toLogIndex(logs)
  const out: Record<DayKey, DayOutcome> = {}
  for (const d of eachDayKey(from, to)) out[d] = outcomeOn(habit, idx, d, today)
  return out
}
