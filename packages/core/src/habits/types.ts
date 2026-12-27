import type { DayKey } from '../dates/day-key'
import type { HabitFrequency, HabitLogStatus, HabitType } from './constants'
import type { HabitPause } from './pause'

/** The subset of a habit the engine needs. Both the Prisma row and the API DTO map onto it. */
export interface HabitSchedule {
  type: HabitType
  /** Numeric habits only. `null` means "any positive value counts". */
  targetValue: number | null
  frequencyType: HabitFrequency
  /** Weekdays (0 = Sun … 6 = Sat) for `specific_days`; a count 1–7 for `times_per_week`. */
  frequencyValues: number[] | number | null
  /** First day the habit is tracked. Days before it are neither due nor missed. */
  startDate: DayKey
  /** Breaks that protect the streak. A paused day is not scheduled. */
  pauses?: HabitPause[]
}

export interface HabitLogLike {
  date: DayKey
  status: HabitLogStatus
  value?: number | null
}

/**
 * What a single day means for a habit.
 * - `pending`      — due today and not logged yet (never a failure)
 * - `not_due`      — not scheduled (or a times-per-week day with nothing logged)
 * - `before_start` — earlier than the habit's start date
 * - `future`       — after today
 */
export type DayOutcome =
  'completed' | 'partial' | 'skipped' | 'missed' | 'pending' | 'not_due' | 'before_start' | 'future'

export interface Streak {
  length: number
  unit: 'days' | 'weeks'
}

export interface StreakDetail extends Streak {
  /** True when the walk hit the start date without a break — the streak may extend further back. */
  reachedStart: boolean
}

export type WeekState = 'met' | 'on_track' | 'at_risk' | 'failed' | 'paused'

export interface WeeklyProgress {
  weekStart: DayKey
  weekEnd: DayKey
  done: number
  /** The weekly count, reduced when skipped/pre-start days leave fewer eligible days. */
  target: number
  /** Unlogged days from today to the end of the week that could still be completed. */
  remainingEligibleDays: number
  state: WeekState
}

export interface CompletionRate {
  completed: number
  due: number
  /** `null` when nothing was due in the range. */
  rate: number | null
}

export interface HabitStats {
  currentStreak: Streak
  longestStreak: Streak
  last7: CompletionRate
  last30: CompletionRate
  totalCompletions: number
  lastCompletedOn: DayKey | null
}
