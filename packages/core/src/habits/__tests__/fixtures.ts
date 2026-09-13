import { addDaysKey, type DayKey } from '../../dates/day-key'
import type { HabitLogStatus } from '../constants'
import type { HabitLogLike, HabitSchedule } from '../types'

export function habit(overrides: Partial<HabitSchedule> = {}): HabitSchedule {
  return {
    type: 'boolean',
    targetValue: null,
    frequencyType: 'daily',
    frequencyValues: null,
    startDate: '2026-01-01',
    ...overrides
  }
}

export function log(
  date: DayKey,
  status: HabitLogStatus = 'completed',
  value?: number
): HabitLogLike {
  return { date, status, value: value ?? null }
}

/** One completed log per day in `[from, from + n)`. */
export function run(from: DayKey, n: number, status: HabitLogStatus = 'completed'): HabitLogLike[] {
  return Array.from({ length: n }, (_, i) => log(addDaysKey(from, i), status))
}
