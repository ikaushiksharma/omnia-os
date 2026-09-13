'use client'

import { type Habit, type HabitLog, habitsApi } from '@repo/api-client'
import {
  addDaysKey,
  type DayKey,
  type HabitLogLike,
  isListedOn,
  outcomeOn,
  weeklyProgress
} from '@repo/core'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { habitKeys } from './habits-keys'

export function useHabitList(includeArchived = false) {
  return useQuery({
    queryKey: habitKeys.list(includeArchived),
    queryFn: () => habitsApi.list(includeArchived)
  })
}

export function useHabitDay(date: DayKey | null, today: DayKey | null) {
  return useQuery({
    queryKey: habitKeys.day(date ?? '', today ?? ''),
    queryFn: () => habitsApi.day({ date: date!, today: today! }),
    enabled: Boolean(date && today),
    placeholderData: (prev) => prev
  })
}

export function useLogsRange(from: DayKey | null, to: DayKey | null) {
  return useQuery({
    queryKey: habitKeys.logs(from ?? '', to ?? ''),
    queryFn: () => habitsApi.logs({ from: from!, to: to! }),
    enabled: Boolean(from && to),
    placeholderData: (prev) => prev
  })
}

export type LogsByHabit = Map<string, Map<DayKey, HabitLogLike>>

export function groupLogs(logs: HabitLog[] | undefined): LogsByHabit {
  const map: LogsByHabit = new Map()
  for (const log of logs ?? []) {
    const byDate = map.get(log.habitId)
    if (byDate) byDate.set(log.date, log)
    else map.set(log.habitId, new Map([[log.date, log]]))
  }
  return map
}

const EMPTY = new Map<DayKey, HabitLogLike>()

/** Done/total for a day across habits, with the same rules as the API's day summary. */
export function dayProgress(habits: Habit[], logs: LogsByHabit, date: DayKey, today: DayKey) {
  let done = 0
  let total = 0
  for (const habit of habits) {
    if (habit.startDate > date) continue
    const idx = logs.get(habit.id) ?? EMPTY
    if (!isListedOn(habit, idx, date)) continue
    const outcome = outcomeOn(habit, idx, date, today)
    if (outcome === 'skipped') continue
    total++
    if (
      outcome === 'completed' ||
      (habit.frequencyType === 'times_per_week' &&
        weeklyProgress(habit, idx, date, today).state === 'met')
    ) {
      done++
    }
  }
  return { done, total }
}

/** Active habits plus the logs of one week, grouped for the engine. */
export function useWeekData(weekStart: DayKey | null) {
  const habits = useHabitList(false)
  const weekEnd = weekStart ? addDaysKey(weekStart, 6) : null
  const logs = useLogsRange(weekStart, weekEnd)
  const grouped = useMemo(() => groupLogs(logs.data), [logs.data])
  return { habits, logs, grouped }
}
