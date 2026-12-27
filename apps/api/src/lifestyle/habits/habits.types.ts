import type {
  DayOutcome,
  HabitFrequency,
  HabitLogStatus,
  HabitPause,
  HabitStats,
  HabitTimeOfDay,
  HabitType,
  Streak,
  WeeklyProgress
} from '@repo/core'
import type {
  HabitFrequency as PrismaHabitFrequency,
  HabitLogStatus as PrismaHabitLogStatus,
  HabitTimeOfDay as PrismaHabitTimeOfDay,
  HabitType as PrismaHabitType
} from '../../generated/prisma/client'

// Compile-time guard: `check-types` fails if the Prisma enums and the @repo/core unions that the
// DTOs and the web app use ever drift apart.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false
type Assert<T extends true> = T
export type _EnumsInSync = [
  Assert<Same<PrismaHabitType, HabitType>>,
  Assert<Same<PrismaHabitFrequency, HabitFrequency>>,
  Assert<Same<PrismaHabitTimeOfDay, HabitTimeOfDay>>,
  Assert<Same<PrismaHabitLogStatus, HabitLogStatus>>
]

export interface HabitReminderDto {
  reminderTime: string
  isEnabled: boolean
}

/** A habit as the API returns it. Mirrors `Habit` in packages/api-client/src/habits.ts. */
export interface HabitDto {
  id: string
  name: string
  description: string | null
  icon: string | null
  color: string | null
  type: HabitType
  targetValue: number | null
  unit: string | null
  stepValue: number | null
  frequencyType: HabitFrequency
  frequencyValues: number[] | number | null
  timeOfDay: HabitTimeOfDay
  startDate: string
  position: number
  archivedAt: string | null
  presetKey: string | null
  category: string | null
  pauses: HabitPause[]
  reminder: HabitReminderDto | null
  createdAt: string
  updatedAt: string
}

export interface HabitLogDto {
  habitId: string
  date: string
  status: HabitLogStatus
  value: number | null
  note: string | null
  updatedAt: string
}

export interface HabitDayItem {
  habit: HabitDto
  log: HabitLogDto | null
  outcome: DayOutcome
  streak: Streak
  weekly: WeeklyProgress | null
  /** Still wants doing today (false for past dates). */
  needsAttention: boolean
}

export interface HabitDayResponse {
  date: string
  today: string
  items: HabitDayItem[]
  summary: { total: number; done: number; remaining: number }
}

export interface HabitLogResult {
  log: HabitLogDto | null
  outcome: DayOutcome
  streak: Streak
  weekly: WeeklyProgress | null
}

export interface HabitStatsResponse {
  habit: HabitDto
  today: string
  stats: HabitStats
  from: string
  to: string
  outcomes: Record<string, DayOutcome>
  weekdays: { weekday: number; completed: number; due: number; rate: number | null }[]
  journal: HabitLogDto[]
}
