'use client'

import type { Habit } from '@repo/api-client'
import {
  addDaysKey,
  type DayKey,
  dayKeyToLocalDate,
  eachDayKey,
  minDayKey,
  startOfWeekKey
} from '@repo/core'
import { Button } from '@repo/ui/components/button'
import { cn } from '@repo/ui/lib/utils'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef } from 'react'
import { ProgressRing } from './progress-ring'
import { dayProgress, type LogsByHabit } from './use-habit-queries'

/**
 * The selected day's week, Monday first, each day wearing its completion ring. Future days are
 * disabled; arrow keys move between days.
 */
export function DateStrip({
  selected,
  today,
  onSelect,
  habits,
  logs
}: {
  selected: DayKey
  today: DayKey
  onSelect: (date: DayKey) => void
  habits: Habit[] | undefined
  logs: LogsByHabit
}) {
  const weekStart = startOfWeekKey(selected)
  const days = eachDayKey(weekStart, addDaysKey(weekStart, 6))
  const refs = useRef<Record<string, HTMLButtonElement | null>>({})

  const move = (to: DayKey) => {
    const target = minDayKey(to, today)
    onSelect(target)
    requestAnimationFrame(() => refs.current[target]?.focus())
  }

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon"
        className="size-9 shrink-0"
        onClick={() => move(addDaysKey(selected, -7))}
        aria-label="Previous week"
      >
        <ChevronLeft />
      </Button>
      <fieldset className="grid flex-1 grid-cols-7 gap-0.5 sm:gap-1">
        <legend className="sr-only">Choose a day</legend>
        {days.map((d) => {
          const future = d > today
          const isSelected = d === selected
          const date = dayKeyToLocalDate(d)
          const progress = habits && !future ? dayProgress(habits, logs, d, today) : null
          const ratio = progress?.total ? progress.done / progress.total : 0
          return (
            <button
              key={d}
              ref={(el) => {
                refs.current[d] = el
              }}
              type="button"
              aria-pressed={isSelected}
              aria-current={d === today ? 'date' : undefined}
              aria-label={`${date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}${progress ? `, ${progress.done} of ${progress.total} done` : ''}`}
              tabIndex={isSelected ? 0 : -1}
              disabled={future}
              onClick={() => onSelect(d)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  e.preventDefault()
                  move(addDaysKey(d, -1))
                }
                if (e.key === 'ArrowRight') {
                  e.preventDefault()
                  move(addDaysKey(d, 1))
                }
              }}
              className={cn(
                'flex flex-col items-center gap-1 rounded-xl py-1.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-35',
                isSelected ? 'bg-primary/10 ring-1 ring-primary/30' : 'hover:bg-muted'
              )}
            >
              <span
                className={cn(
                  'text-xs font-medium uppercase',
                  d === today ? 'text-primary' : 'text-muted-foreground'
                )}
              >
                {date.toLocaleDateString(undefined, { weekday: 'narrow' })}
              </span>
              <ProgressRing
                ratio={ratio}
                size={34}
                stroke={3}
                color={ratio >= 1 ? 'var(--viz-good)' : 'var(--viz-3)'}
              >
                <span className={cn('text-xs tabular-nums', isSelected && 'font-semibold')}>
                  {date.getDate()}
                </span>
              </ProgressRing>
            </button>
          )
        })}
      </fieldset>
      <Button
        variant="ghost"
        size="icon"
        className="size-9 shrink-0"
        onClick={() => move(addDaysKey(selected, 7))}
        disabled={addDaysKey(weekStart, 7) > today}
        aria-label="Next week"
      >
        <ChevronRight />
      </Button>
    </div>
  )
}
