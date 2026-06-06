'use client'

import {
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  isSameMonth,
  isToday,
  startOfMonth
} from 'date-fns'
import { Calendar as CalendarIcon, Flame, Target, Trophy, X } from 'lucide-react'
import { useMemo } from 'react'
import { Habit, useHabitStore } from '@/lib/store/habits-store'
import { calculateStreaks, getCompletionRate, parseLocalDate } from '@/lib/utils/habit-utils'

interface HabitAnalyticsProps {
  habit: Habit
  todayDateStr: string // Currently selected date in UI, or actual today
  onClose: () => void
}

export default function HabitAnalytics({ habit, todayDateStr, onClose }: HabitAnalyticsProps) {
  const { logs } = useHabitStore()

  const { currentStreak, bestStreak } = useMemo(
    () => calculateStreaks(habit, logs, todayDateStr),
    [habit, logs, todayDateStr]
  )

  const completionRate = useMemo(
    () => getCompletionRate(habit, logs, todayDateStr),
    [habit, logs, todayDateStr]
  )

  // Mini calendar logic (Current month)
  const calendarDays = useMemo(() => {
    const today = parseLocalDate(todayDateStr)
    const monthStart = startOfMonth(today)
    const monthEnd = endOfMonth(today)

    const days = eachDayOfInterval({ start: monthStart, end: monthEnd })

    // Calculate leading empty spaces to align first day with correct weekday (0 = Sunday)
    const startWeekday = getDay(monthStart)
    const leadingEmptyDays = Array.from({ length: startWeekday }).map((_, i) => `empty-${i}`)

    return { days, leadingEmptyDays, monthName: format(today, 'MMMM yyyy') }
  }, [todayDateStr])

  const habitLogs = useMemo(() => {
    const map = new Map<string, string>() // date -> status
    logs.forEach((l) => {
      if (l.habitId === habit.id) {
        map.set(l.date, l.status)
      }
    })
    return map
  }, [logs, habit.id])

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-zinc-900 rounded-3xl sm:rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in slide-in-from-bottom-8 sm:slide-in-from-bottom-0 sm:zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/50">
          <div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">{habit.name}</h2>
            <p className="text-xs text-slate-500 uppercase tracking-wider mt-1 font-medium">
              {habit.frequencyType.replace('_', ' ')} • {habit.timeOfDay}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-full transition-colors self-start"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-8">
          {/* Stats Grid */}
          <div className="grid grid-cols-3 gap-4">
            <div className="flex flex-col items-center justify-center p-4 bg-orange-50 dark:bg-orange-950/30 rounded-2xl border border-orange-100 dark:border-orange-900/50">
              <Flame size={24} className="text-orange-500 mb-2" />
              <span className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                {currentStreak}
              </span>
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wider mt-1 text-center">
                Current
                <br />
                Streak
              </span>
            </div>

            <div className="flex flex-col items-center justify-center p-4 bg-yellow-50 dark:bg-yellow-950/30 rounded-2xl border border-yellow-100 dark:border-yellow-900/50">
              <Trophy size={24} className="text-yellow-500 mb-2" />
              <span className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                {bestStreak}
              </span>
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wider mt-1 text-center">
                Best
                <br />
                Streak
              </span>
            </div>

            <div className="flex flex-col items-center justify-center p-4 bg-blue-50 dark:bg-blue-950/30 rounded-2xl border border-blue-100 dark:border-blue-900/50">
              <Target size={24} className="text-blue-500 mb-2" />
              <span className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                {completionRate}%
              </span>
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wider mt-1 text-center">
                30-Day
                <br />
                Rate
              </span>
            </div>
          </div>

          {/* Mini Calendar */}
          <div className="bg-slate-50 dark:bg-zinc-800/30 rounded-2xl p-5 border border-slate-100 dark:border-zinc-800">
            <div className="flex items-center space-x-2 mb-4">
              <CalendarIcon size={18} className="text-slate-400" />
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                {calendarDays.monthName}
              </h3>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-2">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                <div key={i} className="text-[10px] font-bold text-slate-400">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {calendarDays.leadingEmptyDays.map((k) => (
                <div key={k} className="aspect-square" />
              ))}

              {calendarDays.days.map((date) => {
                const dateStr = format(date, 'yyyy-MM-dd')
                const status = habitLogs.get(dateStr)
                const isTodayDate = isToday(date)

                let bgColor =
                  'bg-white dark:bg-zinc-800/80 border border-slate-100 dark:border-zinc-700' // empty
                let textColor = 'text-slate-500 dark:text-slate-400'

                if (status === 'completed') {
                  bgColor = 'bg-green-500 border-green-500'
                  textColor = 'text-white'
                } else if (status === 'skipped') {
                  bgColor = 'bg-slate-200 dark:bg-zinc-700 border-slate-300 dark:border-zinc-600'
                  textColor = 'text-slate-400 dark:text-slate-500'
                } else if (status === 'failed') {
                  bgColor = 'bg-red-100 dark:bg-red-900/30 border-red-200 dark:border-red-800'
                  textColor = 'text-red-500 dark:text-red-400'
                } else {
                  // Not logged. If past day, it might be implicitly missed depending on schedule.
                  // We'll leave it empty to keep UI clean, or could color it if past and scheduled.
                  // For now, MVP keeps it empty.
                }

                return (
                  <div
                    key={dateStr}
                    className={`aspect-square flex items-center justify-center rounded-lg text-xs font-medium transition-colors ${bgColor} ${isTodayDate && status !== 'completed' ? 'ring-2 ring-blue-400 ring-offset-1 dark:ring-offset-zinc-900' : ''}`}
                    title={dateStr}
                  >
                    <span className={textColor}>{format(date, 'd')}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
