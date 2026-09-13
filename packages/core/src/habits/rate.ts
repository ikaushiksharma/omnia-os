import {
  addDaysKey,
  type DayKey,
  eachDayKey,
  maxDayKey,
  minDayKey,
  startOfWeekKey
} from '../dates/day-key'
import { isDueOn, type LogsInput, outcomeOn, toLogIndex } from './schedule'
import type { CompletionRate, HabitSchedule } from './types'
import { weeklyProgress } from './weekly'

/**
 * Share of due days completed in `[from, to]` (clamped to the start date and today). Skipped
 * days leave the denominator; an unlogged or in-progress today is not counted against you.
 * Times-per-week habits are measured per week against the (skip-adjusted) weekly target, and
 * the current week only counts against you once it can no longer be met.
 */
export function completionRate(
  habit: HabitSchedule,
  logs: LogsInput,
  from: DayKey,
  to: DayKey,
  today: DayKey
): CompletionRate {
  const idx = toLogIndex(logs)
  const start = maxDayKey(from, habit.startDate)
  const end = minDayKey(to, today)
  let completed = 0
  let due = 0
  if (start > end) return { completed, due, rate: null }

  if (habit.frequencyType === 'times_per_week') {
    for (let w = startOfWeekKey(start); w <= end; w = addDaysKey(w, 7)) {
      const week = weeklyProgress(habit, idx, w, today)
      if (week.state === 'paused') continue
      const credited = Math.min(week.done, week.target)
      const settled = week.weekEnd < today || week.state === 'met' || week.state === 'failed'
      completed += credited
      due += settled ? week.target : credited
    }
  } else {
    for (const d of eachDayKey(start, end)) {
      if (!isDueOn(habit, d)) continue
      const outcome = outcomeOn(habit, idx, d, today)
      if (outcome === 'completed') {
        completed++
        due++
      } else if (outcome === 'missed' || (outcome === 'partial' && d !== today)) {
        due++
      }
    }
  }
  return { completed, due, rate: due > 0 ? completed / due : null }
}
