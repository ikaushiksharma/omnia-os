'use client'

import { eachDayOfInterval, endOfMonth, format, getDay, isToday, startOfMonth } from 'date-fns'
import { Calendar as CalendarIcon, Flame, Quote, Target, Trophy, X } from 'lucide-react'
import { useMemo } from 'react'
import { Habit, useHabitStore } from '@/lib/store/habits-store'
import { calculateStreaks, getCompletionRate, parseLocalDate } from '@/lib/utils/habit-utils'

interface HabitAnalyticsProps {
  habit: Habit
  todayDateStr: string
  onClose: () => void
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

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

  // SVG ring for completion rate
  const radius = 22
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (completionRate / 100) * circumference

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/10 dark:bg-black/60 backdrop-blur-md animate-in fade-in-0 duration-200">
      {/* Backdrop button for semantic clicks and keypress closing */}
      <button
        type="button"
        className="absolute inset-0 w-full h-full cursor-default bg-transparent border-0 outline-none"
        onClick={onClose}
        aria-label="Close modal"
      />

      <div
        className="relative glass-tier-3 border border-glass-border w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-250 z-10"
        role="dialog"
        aria-modal="true"
        aria-label={`${habit.name} details`}
      >
        {/* ── Header ── */}
        <div className="relative px-5 pt-5 pb-4 border-b border-border/60">
          {/* close */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
          >
            <X size={15} />
          </button>

          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-1">
            Habit Details
          </p>
          <h2 className="text-lg font-bold text-foreground leading-tight pr-8">{habit.name}</h2>
          <div className="flex items-center gap-2 mt-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-semibold capitalize">
              {habit.frequencyType.replace('_', ' ')}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-[10px] font-semibold capitalize">
              {habit.timeOfDay}
            </span>
            {habit.type === 'numeric' && habit.targetValue && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-[10px] font-semibold">
                Target: {habit.targetValue}
              </span>
            )}
          </div>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto max-h-[72vh]">
          {/* ── Stats ── */}
          <div className="grid grid-cols-3 gap-2.5">
            {/* Current Streak */}
            <div className="flex flex-col items-center justify-center gap-1.5 py-4 px-2 rounded-xl bg-orange-400/10 border border-orange-400/25">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-orange-400/20">
                <Flame size={15} className="text-orange-400" />
              </div>
              <span className="text-2xl font-extrabold text-foreground tabular-nums leading-none">
                {currentStreak}
              </span>
              <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest text-center">
                Streak
              </span>
            </div>

            {/* Best Streak */}
            <div className="flex flex-col items-center justify-center gap-1.5 py-4 px-2 rounded-xl bg-yellow-400/10 border border-yellow-400/25">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-yellow-400/20">
                <Trophy size={15} className="text-yellow-400" />
              </div>
              <span className="text-2xl font-extrabold text-foreground tabular-nums leading-none">
                {bestStreak}
              </span>
              <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest text-center">
                Best
              </span>
            </div>

            {/* Completion rate with SVG ring */}
            <div className="flex flex-col items-center justify-center gap-1.5 py-4 px-2 rounded-xl bg-primary/10 border border-primary/25">
              <div className="relative flex items-center justify-center w-8 h-8">
                <svg
                  width="32"
                  height="32"
                  className="-rotate-90"
                  viewBox="0 0 56 56"
                  role="img"
                  aria-label={`Completion rate: ${completionRate}%`}
                >
                  <title>Completion rate: {completionRate}%</title>
                  <circle
                    cx="28"
                    cy="28"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="5"
                    className="text-primary/20"
                  />
                  <circle
                    cx="28"
                    cy="28"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="5"
                    strokeLinecap="round"
                    className="text-primary transition-all duration-700"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                  />
                </svg>
                <Target size={11} className="absolute text-primary" />
              </div>
              <span className="text-2xl font-extrabold text-foreground tabular-nums leading-none">
                {completionRate}
                <span className="text-sm font-semibold text-muted-foreground">%</span>
              </span>
              <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest text-center">
                30-Day
              </span>
            </div>
          </div>

          {/* ── Calendar ── */}
          <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <CalendarIcon size={13} className="text-muted-foreground" />
                <h3 className="text-xs font-semibold text-foreground">{calendarDays.monthName}</h3>
              </div>
              {/* Legend */}
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 text-[9px] text-muted-foreground">
                  <span className="w-2 h-2 rounded-sm bg-emerald-500 inline-block" />
                  Done
                </span>
                <span className="flex items-center gap-1 text-[9px] text-muted-foreground">
                  <span className="w-2 h-2 rounded-sm bg-destructive/40 inline-block" />
                  Miss
                </span>
              </div>
            </div>

            {/* Weekday headers */}
            <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
              {WEEKDAYS.map((day) => (
                <div key={day} className="text-[9px] font-bold text-muted-foreground/70 py-0.5">
                  {day}
                </div>
              ))}
            </div>

            {/* Day cells */}
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.leadingEmptyDays.map((k) => (
                <div key={k} className="aspect-square" />
              ))}

              {calendarDays.days.map((date) => {
                const dateStr = format(date, 'yyyy-MM-dd')
                const entry = habitLogs.get(dateStr)
                const isTodayDate = isToday(date)

                let cellClass = 'bg-muted/30 text-muted-foreground/40'
                if (entry?.status === 'completed')
                  cellClass = 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30'
                else if (entry?.status === 'skipped') cellClass = 'bg-primary/15 text-primary/60'
                else if (entry?.status === 'failed')
                  cellClass = 'bg-destructive/20 text-destructive/70'

                return (
                  <div
                    key={dateStr}
                    title={`${format(date, 'MMM d')}${entry?.note ? ` — "${entry.note}"` : ''}`}
                    className={`aspect-square flex items-center justify-center rounded-md text-[10px] font-semibold transition-all ${cellClass} ${
                      isTodayDate ? 'ring-2 ring-primary ring-offset-1 ring-offset-background' : ''
                    } ${entry?.note ? 'ring-1 ring-primary/40' : ''}`}
                  >
                    {format(date, 'd')}
                  </div>
                )
              })}
            </div>
          </div>

          {/* ── Journal / Notes ── */}
          {notesHistory.length > 0 && (
            <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
              <div className="flex items-center gap-2 mb-3">
                <Quote size={13} className="text-muted-foreground" />
                <h3 className="text-xs font-semibold text-foreground">Journal</h3>
                <span className="ml-auto text-[10px] text-muted-foreground">
                  {notesHistory.length} entries
                </span>
              </div>
              <div className="space-y-2.5">
                {notesHistory.map((log) => (
                  <div key={log.id} className="flex gap-3 items-start">
                    <span className="shrink-0 mt-0.5 px-1.5 py-0.5 rounded-md bg-primary/15 text-primary text-[9px] font-bold uppercase tracking-wide">
                      {format(parseLocalDate(log.date), 'MMM d')}
                    </span>
                    <p className="text-xs text-foreground/70 leading-relaxed italic">
                      "{log.note}"
                    </p>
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
