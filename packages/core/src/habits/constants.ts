/**
 * The single source of truth for habit enums. The Prisma enums use these exact lowercase
 * members, so the generated client's unions are textually identical — apps/api asserts that at
 * compile time — and API DTOs validate against these arrays with `@IsIn`.
 */
export const HABIT_TYPES = ['boolean', 'numeric'] as const
export type HabitType = (typeof HABIT_TYPES)[number]

export const HABIT_FREQUENCIES = ['daily', 'specific_days', 'times_per_week'] as const
export type HabitFrequency = (typeof HABIT_FREQUENCIES)[number]

export const HABIT_TIMES_OF_DAY = ['morning', 'afternoon', 'evening', 'anytime'] as const
export type HabitTimeOfDay = (typeof HABIT_TIMES_OF_DAY)[number]

/**
 * - `completed` — done (numeric: value reached the target)
 * - `partial`   — numeric habit with some progress below target; server-derived, never sent
 * - `skipped`   — deliberately excused; pauses a streak, never breaks it
 * - `missed`    — explicitly marked as not done; breaks a streak
 *
 * "Not logged" is the absence of a row — un-checking deletes the log.
 */
export const HABIT_LOG_STATUSES = ['completed', 'partial', 'skipped', 'missed'] as const
export type HabitLogStatus = (typeof HABIT_LOG_STATUSES)[number]

/** Statuses a client may send; `partial` is derived from the value. */
export const USER_LOG_STATUSES = ['completed', 'skipped', 'missed'] as const
export type UserLogStatus = (typeof USER_LOG_STATUSES)[number]

export const HABIT_TIME_OF_DAY_LABELS: Record<HabitTimeOfDay, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
  anytime: 'Anytime'
}

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const

/** Palette keys resolved to theme-aware colours by the web app. */
export const HABIT_COLORS = [
  'violet',
  'blue',
  'cyan',
  'emerald',
  'lime',
  'amber',
  'orange',
  'rose',
  'pink',
  'slate'
] as const
export type HabitColor = (typeof HABIT_COLORS)[number]

export const HABIT_NAME_MAX = 80
export const HABIT_DESCRIPTION_MAX = 500
export const HABIT_UNIT_MAX = 24
export const HABIT_CATEGORY_MAX = 40
export const HABIT_LOG_NOTE_MAX = 1000
/** How far back any single logs query may reach. */
export const HABIT_LOG_RANGE_MAX_DAYS = 400
