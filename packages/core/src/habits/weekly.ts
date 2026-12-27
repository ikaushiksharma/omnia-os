import { addDaysKey, type DayKey, eachDayKey, startOfWeekKey } from '../dates/day-key'
import { isPausedOn } from './pause'
import { isSatisfied, type LogsInput, timesPerWeek, toLogIndex } from './schedule'
import type { HabitSchedule, WeeklyProgress, WeekState } from './types'

/**
 * Progress through the week containing `date`. Skipped and paused days and days before the start date
 * shrink the target, so a week with a 5-day vacation asks for at most 2 completions.
 */
export function weeklyProgress(
  habit: HabitSchedule,
  logs: LogsInput,
  date: DayKey,
  today: DayKey,
  weekStartsOn: 0 | 1 = 1
): WeeklyProgress {
  const idx = toLogIndex(logs)
  const weekStart = startOfWeekKey(date, weekStartsOn)
  const weekEnd = addDaysKey(weekStart, 6)
  let done = 0
  let skipped = 0
  let eligible = 0
  let remaining = 0

  for (const d of eachDayKey(weekStart, weekEnd)) {
    if (d < habit.startDate) continue
    eligible++
    const log = idx.get(d)
    const paused = isPausedOn(habit, d) && !isSatisfied(habit, log)
    if (log?.status === 'skipped' || paused) {
      skipped++
      continue
    }
    if (d > today) {
      remaining++
      continue
    }
    if (isSatisfied(habit, log)) {
      done++
      continue
    }
    if (d === today && log?.status !== 'missed') remaining++
  }

  const target = Math.min(timesPerWeek(habit), eligible - skipped)
  let state: WeekState
  if (target <= 0) state = 'paused'
  else if (done >= target) state = 'met'
  else if (done + remaining < target) state = 'failed'
  else if (done + remaining === target) state = 'at_risk'
  else state = 'on_track'

  return { weekStart, weekEnd, done, target, remainingEligibleDays: remaining, state }
}
