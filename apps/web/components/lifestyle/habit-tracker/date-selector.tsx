'use client'

import { format, isSameDay, subDays } from 'date-fns'
import { useEffect, useMemo, useRef } from 'react'
import { getLocalDateString, parseLocalDate } from '@/lib/utils/habit-utils'

interface DateSelectorProps {
  selectedDate: string
  onSelectDate: (date: string) => void
}

export default function DateSelector({ selectedDate, onSelectDate }: DateSelectorProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  // Generate a list of dates to show. Let's do past 14 days up to today.
  const dates = useMemo(() => {
    const today = new Date()
    const days = []
    for (let i = 14; i >= 0; i--) {
      days.push(subDays(today, i))
    }
    return days
  }, [])

  // Auto scroll to the right (today) on mount
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollLeft = containerRef.current.scrollWidth
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className="flex items-center space-x-3 overflow-x-auto no-scrollbar pb-2 snap-x"
    >
      {dates.map((date) => {
        const dateStr = getLocalDateString(date)
        const isSelected = selectedDate === dateStr
        const isTodayDate = isSameDay(date, new Date())

        return (
          <button
            key={dateStr}
            onClick={() => onSelectDate(dateStr)}
            className={`flex flex-col items-center justify-center min-w-[3.5rem] h-16 rounded-2xl transition-all snap-end ${
              isSelected
                ? 'bg-slate-900 text-white dark:bg-slate-50 dark:text-slate-900 shadow-md scale-105'
                : 'bg-white text-slate-500 hover:bg-slate-100 dark:bg-zinc-900 dark:text-slate-400 dark:hover:bg-zinc-800'
            }`}
          >
            <span
              className={`text-[10px] font-medium uppercase tracking-wider ${isSelected ? 'opacity-90' : 'opacity-70'}`}
            >
              {format(date, 'EEE')}
            </span>
            <span
              className={`text-lg font-bold mt-0.5 ${isSelected ? '' : 'text-slate-800 dark:text-slate-200'}`}
            >
              {format(date, 'd')}
            </span>
            {isTodayDate && !isSelected && (
              <span className="w-1 h-1 rounded-full bg-blue-500 mt-1 absolute bottom-2" />
            )}
          </button>
        )
      })}
    </div>
  )
}
