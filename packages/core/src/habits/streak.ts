import { addDaysKey, type DayKey, startOfWeekKey } from '../dates/day-key'
import { isDueOn, type LogIndex, type LogsInput, outcomeOn, toLogIndex } from './schedule'
import type { HabitSchedule, Streak, StreakDetail } from './types'
import { weeklyProgress } from './weekly'

/*
 * Streak rules, shared by every surface:
 *   completed on a due day  → +1
 *   skipped / not due       → paused (neither counts nor breaks)
 *   pending or partial today → still open, does not break
 *   missed / partial (past) / unlogged past due day → breaks
 * Times-per-week habits count consecutive weeks that met their target instead of days.
 */

export function currentStreak(habit: HabitSchedule, logs: LogsInput, today: DayKey): Streak {
  const { length, unit } = currentStreakDetail(habit, logs, today)
  return { length, unit }
}

/**
 * `currentStreak` plus whether the walk reached `habit.startDate` without finding a break.
 * Callers that only loaded recent logs (and passed a correspondingly later start date) use it
 * to detect a streak longer than their window and reload the full history.
 */
export function currentStreakDetail(
  habit: HabitSchedule,
  logs: LogsInput,
  today: DayKey
): StreakDetail {
  const idx = toLogIndex(logs)
  if (habit.frequencyType === 'times_per_week') {
    return { ...currentWeekStreak(habit, idx, today), unit: 'weeks' }
  }
  let length = 0
  for (let d = today; d >= habit.startDate; d = addDaysKey(d, -1)) {
    const outcome = outcomeOn(habit, idx, d, today)
    if (d === today && (outcome === 'pending' || outcome === 'partial')) continue
    if (outcome === 'missed' || outcome === 'partial')
      return { length, unit: 'days', reachedStart: false }
    if (outcome === 'completed' && isDueOn(habit, d)) length++
  }
  return { length, unit: 'days', reachedStart: true }
}

export function longestStreak(habit: HabitSchedule, logs: LogsInput, today: DayKey): Streak {
  const idx = toLogIndex(logs)
  if (habit.frequencyType === 'times_per_week') {
    return { length: longestWeekStreak(habit, idx, today), unit: 'weeks' }
  }
  let best = 0
  let run = 0
  for (let d = habit.startDate; d <= today; d = addDaysKey(d, 1)) {
    const outcome = outcomeOn(habit, idx, d, today)
    if (outcome === 'completed' && isDueOn(habit, d)) {
      run++
      if (run > best) best = run
    } else if (outcome === 'missed' || (outcome === 'partial' && d !== today)) {
      run = 0
    }
  }
  return { length: best, unit: 'days' }
}

function currentWeekStreak(
  habit: HabitSchedule,
  idx: LogIndex,
  today: DayKey
): { length: number; reachedStart: boolean } {
  if (today < habit.startDate) return { length: 0, reachedStart: true }
  const current = weeklyProgress(habit, idx, today, today)
  if (current.state === 'failed') return { length: 0, reachedStart: false }
  // An unfinished week keeps the streak alive but only adds once it is met.
  let length = current.state === 'met' ? 1 : 0
  for (let w = addDaysKey(current.weekStart, -7); addDaysKey(w, 6) >= habit.startDate; ) {
    const week = weeklyProgress(habit, idx, w, today)
    if (week.state === 'met') length++
    else if (week.state !== 'paused') return { length, reachedStart: false }
    w = addDaysKey(w, -7)
  }
  return { length, reachedStart: true }
}

function longestWeekStreak(habit: HabitSchedule, idx: LogIndex, today: DayKey): number {
  if (today < habit.startDate) return 0
  const lastWeek = startOfWeekKey(today)
  let best = 0
  let run = 0
  for (let w = startOfWeekKey(habit.startDate); w <= lastWeek; w = addDaysKey(w, 7)) {
    const week = weeklyProgress(habit, idx, w, today)
    if (week.state === 'met') {
      run++
      if (run > best) best = run
    } else if (week.state === 'failed') {
      run = 0
    }
  }
  return best
}
