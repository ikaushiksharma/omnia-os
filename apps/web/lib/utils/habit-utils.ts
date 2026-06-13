import {
  format,
  getDay,
  isBefore,
  isSameDay,
  isSameWeek,
  startOfDay,
  startOfWeek,
  subDays,
  subWeeks
} from 'date-fns'
import { Habit, HabitLog } from '../store/habits-store'

export function getLocalDateString(date: Date): string {
  // Returns YYYY-MM-DD
  return format(date, 'yyyy-MM-dd')
}

export function parseLocalDate(dateStr: string): Date {
  // Parses YYYY-MM-DD into local Date at midnight
  const parts = dateStr.split('-').map(Number)
  const year = parts[0] ?? 2000
  const month = parts[1] ?? 1
  const day = parts[2] ?? 1
  return new Date(year, month - 1, day)
}

function getDayLogs(logs: HabitLog[], dateStr: string) {
  return logs.filter((l) => l.date === dateStr)
}

export function calculateStreaks(habit: Habit, logs: HabitLog[], todayStr: string) {
  let currentStreak = 0
  let bestStreak = 0
  let tempStreak = 0

  const todayDate = parseLocalDate(todayStr)
  const habitLogs = logs.filter((l) => l.habitId === habit.id)

  // Create a fast lookup map for logs by date
  const logMap = new Map<string, HabitLog>()
  for (const log of habitLogs) {
    // If there are multiple logs for a day (shouldn't happen per store logic), take latest
    logMap.set(log.date, log)
  }

  // Sort all logged dates to find best streak by just iterating forward
  // But we also need to account for days where there's NO log.

  const createdDate = parseLocalDate(habit.createdAt.substring(0, 10))
  const startDate = startOfDay(createdDate)

  if (habit.frequencyType === 'times_per_week') {
    // Week based streak
    const targetPerWeek = habit.frequencyValues as number
    const currentWeekStart = startOfWeek(startDate, { weekStartsOn: 1 }) // Monday start
    const thisWeekStart = startOfWeek(todayDate, { weekStartsOn: 1 })

    // Group logs by week
    const weeksMap = new Map<string, HabitLog[]>()
    for (const log of habitLogs) {
      const logD = parseLocalDate(log.date)
      const wStart = format(startOfWeek(logD, { weekStartsOn: 1 }), 'yyyy-MM-dd')
      if (!weeksMap.has(wStart)) weeksMap.set(wStart, [])
      weeksMap.get(wStart)!.push(log)
    }

    let checkWeek = currentWeekStart
    while (checkWeek <= thisWeekStart) {
      const wStr = format(checkWeek, 'yyyy-MM-dd')
      const wLogs = weeksMap.get(wStr) || []

      const completedCount = wLogs.filter((l) => l.status === 'completed').length

      if (completedCount >= targetPerWeek) {
        tempStreak++
        bestStreak = Math.max(bestStreak, tempStreak)
      } else {
        // Did they skip the whole week? Not standard, so we assume miss breaks streak.
        // Exception: if it's THIS week, they still have time to complete it.
        if (isSameWeek(checkWeek, todayDate, { weekStartsOn: 1 })) {
          // don't break streak for current incomplete week
        } else {
          tempStreak = 0
        }
      }

      checkWeek = new Date(checkWeek.getTime() + 7 * 24 * 60 * 60 * 1000)
    }
    currentStreak = tempStreak
  } else {
    // Day based streak
    let checkDate = startDate

    while (checkDate <= todayDate) {
      const dStr = format(checkDate, 'yyyy-MM-dd')
      const isToday = dStr === todayStr

      let isScheduled = true
      if (habit.frequencyType === 'specific_days') {
        const days = habit.frequencyValues as number[]
        const currentDayOfWeek = getDay(checkDate) // 0 is Sunday, 1 is Monday
        // our ui might use 0-6 or 1-7, let's assume 0-6 matching getDay()
        isScheduled = days.includes(currentDayOfWeek)
      }

      if (isScheduled) {
        const log = logMap.get(dStr)

        if (log?.status === 'completed') {
          tempStreak++
          bestStreak = Math.max(bestStreak, tempStreak)
        } else if (log?.status === 'skipped') {
          // Pause streak. Do nothing.
        } else {
          // Missed (either failed or no log)
          if (!isToday) {
            tempStreak = 0 // broke the streak on a past day
          }
        }
      }

      checkDate = new Date(checkDate.getTime() + 24 * 60 * 60 * 1000)
    }
    currentStreak = tempStreak
  }

  return { currentStreak, bestStreak }
}

export function getCompletionRate(habit: Habit, logs: HabitLog[], todayStr: string): number {
  const todayDate = parseLocalDate(todayStr)
  let eligibleDays = 0
  let completedDays = 0

  const createdDate = parseLocalDate(habit.createdAt.substring(0, 10))

  // Max 30 days lookback
  const thirtyDaysAgo = new Date(todayDate.getTime() - 29 * 24 * 60 * 60 * 1000)
  const startCalcDate = createdDate > thirtyDaysAgo ? createdDate : thirtyDaysAgo

  const habitLogs = logs.filter((l) => l.habitId === habit.id)
  const logMap = new Map<string, HabitLog>()
  for (const log of habitLogs) logMap.set(log.date, log)

  if (habit.frequencyType === 'times_per_week') {
    // Simplifying completion rate for times_per_week to just percentage of logs in last 30 days
    // Total target in 4 weeks is targetPerWeek * 4.
    // For MVP we will calculate exact days if possible
    const targetPerWeek = habit.frequencyValues as number
    const targetFor30Days = Math.ceil(30 / 7) * targetPerWeek

    for (const log of habitLogs) {
      const logD = parseLocalDate(log.date)
      if (logD >= startCalcDate && logD <= todayDate && log.status === 'completed') {
        completedDays++
      }
    }

    if (targetFor30Days === 0) return 0
    return Math.min(100, Math.round((completedDays / targetFor30Days) * 100))
  }

  let checkDate = startCalcDate
  while (checkDate <= todayDate) {
    const dStr = format(checkDate, 'yyyy-MM-dd')
    let isScheduled = true

    if (habit.frequencyType === 'specific_days') {
      const days = habit.frequencyValues as number[]
      isScheduled = days.includes(getDay(checkDate))
    }

    if (isScheduled) {
      eligibleDays++
      const log = logMap.get(dStr)
      if (log?.status === 'completed') {
        completedDays++
      }
    }

    checkDate = new Date(checkDate.getTime() + 24 * 60 * 60 * 1000)
  }

  if (eligibleDays === 0) return 0
  return Math.round((completedDays / eligibleDays) * 100)
}
