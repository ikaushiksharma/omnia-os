'use client'

import type { Habit, HabitLog } from '@repo/api-client'
import {
  addDaysKey,
  type DayKey,
  type DayOutcome,
  dayKeyToLocalDate,
  eachDayKey,
  endOfMonthKey,
  startOfWeekKey
} from '@repo/core'
import { Button } from '@repo/ui/components/button'
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/components/popover'
import { cn } from '@repo/ui/lib/utils'
import { Check, Eraser, SkipForward, X } from 'lucide-react'
import { dayLabel, OUTCOME_META } from './habit-display'
import { NumericStepper } from './numeric-stepper'
import { type LogAction, useHabitLog } from './use-habit-actions'

const WEEKDAY_HEADERS = [1, 2, 3, 4, 5, 6, 0]

/**
 * One month, Monday first. Every past day from the start date is a button that opens a small
 * editor, so a forgotten check-in can be backfilled from here.
 */
export function MonthCalendar({
  habit,
  monthStart,
  today,
  outcomes,
  logs
}: {
  habit: Habit
  monthStart: DayKey
  today: DayKey
  outcomes: Record<DayKey, DayOutcome>
  logs: Map<DayKey, HabitLog>
}) {
  const mutation = useHabitLog(habit)
  const write = (date: DayKey, action: LogAction) => mutation.mutate({ date, today, action })
  const monthEnd = endOfMonthKey(monthStart)
  const gridStart = startOfWeekKey(monthStart)
  const gridEnd = addDaysKey(startOfWeekKey(monthEnd), 6)
  const days = eachDayKey(gridStart, gridEnd)

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[11px] text-muted-foreground">
        {WEEKDAY_HEADERS.map((d) => (
          <span key={d}>
            {new Date(2024, 0, d === 0 ? 7 : d).toLocaleDateString(undefined, {
              weekday: 'narrow'
            })}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const inMonth = d >= monthStart && d <= monthEnd
          const outcome = outcomes[d]
          const editable = inMonth && d <= today && d >= habit.startDate
          const meta = outcome ? OUTCOME_META[outcome] : null
          const n = dayKeyToLocalDate(d).getDate()
          const filled = outcome === 'completed' || outcome === 'missed'
          const cell = (
            <span
              className={cn(
                'flex aspect-square w-full items-center justify-center rounded-lg border text-xs tabular-nums transition-colors',
                !inMonth && 'opacity-0',
                filled ? 'border-transparent text-white' : 'border-glass-border/60',
                outcome === 'partial' && 'border-2 border-[var(--viz-warning)]',
                outcome === 'skipped' &&
                  'border-dashed border-[var(--viz-muted)] text-muted-foreground',
                (outcome === 'not_due' || outcome === 'before_start' || outcome === 'future') &&
                  'border-transparent text-muted-foreground/60',
                d === today && 'ring-2 ring-primary ring-offset-1 ring-offset-background'
              )}
              style={filled ? { backgroundColor: meta?.color } : undefined}
            >
              {n}
            </span>
          )
          if (!editable)
            return (
              <div key={d} aria-hidden={!inMonth}>
                {inMonth && cell}
              </div>
            )
          const label = `${dayLabel(d, today)}: ${meta?.label ?? ''}. Edit`
          const log = logs.get(d) ?? null
          return (
            <Popover key={d}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label={label}
                  title={label}
                  className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {cell}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-56 p-3">
                <p className="mb-2 font-medium text-sm">{dayLabel(d, today)}</p>
                {habit.type === 'numeric' ? (
                  <NumericStepper
                    habit={habit}
                    log={log}
                    onSetValue={(value) =>
                      write(d, value > 0 ? { kind: 'set', input: { value } } : { kind: 'clear' })
                    }
                  />
                ) : (
                  <Button
                    size="sm"
                    className="w-full"
                    variant={outcome === 'completed' ? 'outline' : 'default'}
                    onClick={() => write(d, { kind: 'set', input: { status: 'completed' } })}
                  >
                    <Check /> Done
                  </Button>
                )}
                <div className="mt-2 grid grid-cols-3 gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => write(d, { kind: 'set', input: { status: 'skipped' } })}
                    aria-label="Skip"
                  >
                    <SkipForward />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => write(d, { kind: 'set', input: { status: 'missed' } })}
                    aria-label="Missed"
                  >
                    <X />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => write(d, { kind: 'clear' })}
                    disabled={!log}
                    aria-label="Clear"
                  >
                    <Eraser />
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          )
        })}
      </div>
      <ul
        className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground"
        aria-label="Legend"
      >
        {(['completed', 'partial', 'skipped', 'missed'] as const).map((o) => (
          <li key={o} className="flex items-center gap-1.5">
            <span
              className={cn(
                'size-2.5 rounded-sm',
                o === 'partial' && 'border-2 border-[var(--viz-warning)]',
                o === 'skipped' && 'border border-dashed border-[var(--viz-muted)]'
              )}
              style={
                o === 'completed' || o === 'missed'
                  ? { backgroundColor: OUTCOME_META[o].color }
                  : undefined
              }
            />
            {OUTCOME_META[o].label}
          </li>
        ))}
      </ul>
    </div>
  )
}
