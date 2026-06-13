'use client'

import { format, isSameDay, subDays } from 'date-fns'
import { useEffect, useMemo, useRef } from 'react'
import { getLocalDateString, parseLocalDate } from '@/lib/utils/habit-utils'
import { useHabitStore } from '@/lib/store/habits-store'

interface DateSelectorProps {
  selectedDate: string
  onSelectDate: (date: string) => void
}

export default function DateSelector({ selectedDate, onSelectDate }: DateSelectorProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const { logs } = useHabitStore()

  const dates = useMemo(() => {
    const today = new Date()
    const days = []
    for (let i = 13; i >= 0; i--) {
      days.push(subDays(today, i))
    }
    return days
  }, [])

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollLeft = containerRef.current.scrollWidth
    }
  }, [])

  const getDateStatus = (dateStr: string) => {
    const dayLogs = logs.filter((l) => l.date === dateStr)
    if (!dayLogs.length) return null
    const hasCompleted = dayLogs.some((l) => l.status === 'completed')
    const allSkipped = dayLogs.every((l) => l.status === 'skipped')
    if (hasCompleted) return 'has-completion'
    if (allSkipped) return 'all-skipped'
    return 'has-logs'
  }

  return (
    <div
      ref={containerRef}
      className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1"
    >
      {dates.map((date) => {
        const dateStr = getLocalDateString(date)
        const isSelected = selectedDate === dateStr
        const isToday = isSameDay(date, new Date())
        const status = getDateStatus(dateStr)

        return (
          <button
            key={dateStr}
            onClick={() => onSelectDate(dateStr)}
            className={`relative flex flex-col items-center justify-center min-w-[3.25rem] h-[4.25rem] rounded-xl transition-all duration-200 flex-shrink-0 ${
              isSelected
                ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-105'
                : 'glass-tier-2 border border-border text-foreground hover:border-primary/40 hover:bg-accent'
            }`}
          >
            <span
              className={`text-[10px] font-semibold uppercase tracking-wider mb-0.5 ${
                isSelected ? 'text-primary-foreground/80' : 'text-muted-foreground'
              }`}
            >
              {format(date, 'EEE')}
            </span>
            <span
              className={`text-base font-bold ${
                isSelected
                  ? 'text-primary-foreground'
                  : isToday
                    ? 'text-primary'
                    : 'text-foreground'
              }`}
            >
              {format(date, 'd')}
            </span>

            {/* Status dot */}
            {!isSelected && (
              <div className="mt-1 h-1 flex items-center gap-0.5">
                {status === 'has-completion' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                )}
                {status === 'has-logs' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50" />
                )}
              </div>
            )}

            {/* Today indicator when selected */}
            {isToday && isSelected && (
              <span className="absolute -top-1 left-1/2 -translate-x-1/2 text-[9px] font-bold text-primary-foreground/70 uppercase tracking-widest">
                ·
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
