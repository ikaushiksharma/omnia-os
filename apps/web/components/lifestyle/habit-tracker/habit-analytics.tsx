'use client'

import { eachDayOfInterval, endOfMonth, format, getDay, isToday, startOfMonth } from 'date-fns'
import { Calendar as CalendarIcon, Flame, StickyNote, Target, Trophy, X } from 'lucide-react'
import { useMemo } from 'react'
import { Habit, useHabitStore } from '@/lib/store/habits-store'
import { calculateStreaks, getCompletionRate, parseLocalDate } from '@/lib/utils/habit-utils'

interface HabitAnalyticsProps {
  habit: Habit
  todayDateStr: string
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

  const calendarDays = useMemo(() => {
    const today = parseLocalDate(todayDateStr)
    const monthStart = startOfMonth(today)
    const monthEnd = endOfMonth(today)
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd })
    const startWeekday = getDay(monthStart)
    const leadingEmptyDays = Array.from({ length: startWeekday }).map((_, i) => `empty-${i}`)
    return { days, leadingEmptyDays, monthName: format(today, 'MMMM yyyy') }
  }, [todayDateStr])

  const habitLogs = useMemo(() => {
    const map = new Map<string, { status: string; note?: string }>()
    logs.forEach((l) => {
      if (l.habitId === habit.id) {
        map.set(l.date, { status: l.status, note: l.note })
      }
    })
    return map
  }, [logs, habit.id])

  // Notes history - sorted newest first
  const notesHistory = useMemo(() => {
    return logs
      .filter((l) => l.habitId === habit.id && l.note)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5)
  }, [logs, habit.id])

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in-0 duration-200">
      <div className="glass-tier-3 border border-glass-border w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-border">
          <div>
            <h2 className="text-base font-semibold text-foreground">{habit.name}</h2>
            <p className="text-xs text-muted-foreground mt-0.5 capitalize">
              {habit.frequencyType.replace('_', ' ')} · {habit.timeOfDay}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors mt-0.5"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto max-h-[70vh]">
          {/* Stats Grid */}
          <div className="grid grid-cols-3 gap-3">
            <div className="flex flex-col items-center justify-center p-3.5 glass-tier-2 border border-amber-500/20 rounded-xl">
              <Flame size={18} className="text-amber-500 mb-1.5" />
              <span className="text-xl font-bold text-foreground">{currentStreak}</span>
              <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mt-0.5 text-center">
                Current
              </span>
            </div>
            <div className="flex flex-col items-center justify-center p-3.5 glass-tier-2 border border-yellow-500/20 rounded-xl">
              <Trophy size={18} className="text-yellow-500 mb-1.5" />
              <span className="text-xl font-bold text-foreground">{bestStreak}</span>
              <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mt-0.5 text-center">
                Best
              </span>
            </div>
            <div className="flex flex-col items-center justify-center p-3.5 glass-tier-2 border border-primary/20 rounded-xl">
              <Target size={18} className="text-primary mb-1.5" />
              <span className="text-xl font-bold text-foreground">{completionRate}%</span>
              <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mt-0.5 text-center">
                30-Day
              </span>
            </div>
          </div>

          {/* Mini Calendar */}
          <div className="glass-tier-2 border border-border rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <CalendarIcon size={14} className="text-muted-foreground" />
              <h3 className="text-xs font-semibold text-foreground">{calendarDays.monthName}</h3>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                <div key={i} className="text-[10px] font-bold text-muted-foreground py-0.5">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarDays.leadingEmptyDays.map((k) => (
                <div key={k} className="aspect-square" />
              ))}

              {calendarDays.days.map((date) => {
                const dateStr = format(date, 'yyyy-MM-dd')
                const entry = habitLogs.get(dateStr)
                const isTodayDate = isToday(date)

                const cellClass =
                  entry?.status === 'completed'
                    ? 'bg-emerald-500 text-white'
                    : entry?.status === 'skipped'
                      ? 'bg-muted text-muted-foreground'
                      : entry?.status === 'failed'
                        ? 'bg-destructive/20 text-destructive'
                        : 'bg-muted/50 text-muted-foreground'

                return (
                  <div
                    key={dateStr}
                    title={`${dateStr}${entry?.note ? ` – "${entry.note}"` : ''}`}
                    className={`aspect-square flex items-center justify-center rounded-lg text-[11px] font-medium transition-all ${cellClass} ${
                      isTodayDate && !entry
                        ? 'ring-2 ring-primary ring-offset-1 ring-offset-card'
                        : ''
                    }`}
                  >
                    {format(date, 'd')}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Journal / Notes History */}
          {notesHistory.length > 0 && (
            <div className="glass-tier-2 border border-border rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <StickyNote size={14} className="text-muted-foreground" />
                <h3 className="text-xs font-semibold text-foreground">Journal</h3>
              </div>
              <div className="space-y-2">
                {notesHistory.map((log) => (
                  <div
                    key={log.id}
                    className="flex gap-3 py-2 border-b border-border/50 last:border-0"
                  >
                    <span className="text-[11px] text-muted-foreground whitespace-nowrap font-medium pt-0.5">
                      {format(parseLocalDate(log.date), 'MMM d')}
                    </span>
                    <p className="text-xs text-foreground leading-relaxed italic">"{log.note}"</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
