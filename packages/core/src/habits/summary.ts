import { addDaysKey, type DayKey } from '../dates/day-key'
import { completionRate } from './rate'
import { isSatisfied, type LogsInput, outcomeOn, toLogIndex } from './schedule'
import { currentStreak, longestStreak } from './streak'
import type { HabitSchedule, HabitStats } from './types'
import { weeklyProgress } from './weekly'

export function summarize(habit: HabitSchedule, logs: LogsInput, today: DayKey): HabitStats {
  const idx = toLogIndex(logs)
  let totalCompletions = 0
  let lastCompletedOn: DayKey | null = null
  for (const log of idx.values()) {
    if (log.date > today || !isSatisfied(habit, log)) continue
    totalCompletions++
    if (!lastCompletedOn || log.date > lastCompletedOn) lastCompletedOn = log.date
  }
  return {
    currentStreak: currentStreak(habit, idx, today),
    longestStreak: longestStreak(habit, idx, today),
    last7: completionRate(habit, idx, addDaysKey(today, -6), today, today),
    last30: completionRate(habit, idx, addDaysKey(today, -29), today, today),
    totalCompletions,
    lastCompletedOn
  }
}

/**
 * Whether the habit still wants doing today — the predicate behind reminders and the
 * "N left today" count. False once done, skipped, marked missed, or (times-per-week) once the
 * week's target is met.
 */
export function needsAttention(habit: HabitSchedule, logs: LogsInput, today: DayKey): boolean {
  const idx = toLogIndex(logs)
  const outcome = outcomeOn(habit, idx, today, today)
  if (outcome !== 'pending' && outcome !== 'partial') return false
  if (habit.frequencyType === 'times_per_week') {
    const state = weeklyProgress(habit, idx, today, today).state
    return state !== 'met' && state !== 'paused'
  }
  return true
}

/** Whether the habit belongs on the list for `date`: scheduled, or logged anyway. */
export function isListedOn(habit: HabitSchedule, logs: LogsInput, date: DayKey): boolean {
  if (date < habit.startDate) return false
  const idx = toLogIndex(logs)
  if (idx.has(date)) return true
  return outcomeOn(habit, idx, date, date) !== 'not_due'
}
