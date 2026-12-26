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
import { type ReactNode, useState } from 'react'
import { dayLabel, OUTCOME_META } from './habit-display'
import { NumericStepper } from './numeric-stepper'
import { type LogAction, useHabitLog } from './use-habit-actions'

const WEEKDAY_HEADERS = [1, 2, 3, 4, 5, 6, 0]

/** A soft wash of a status colour, so a month of days doesn't shout. */
function tint(color: string | undefined, percent: number) {
  return `color-mix(in srgb, ${color} ${percent}%, transparent)`
}

function DayEditor({
  habit,
  date,
  today,
  outcome,
  log,
  onWrite,
  children
}: {
  habit: Habit
  date: DayKey
  today: DayKey
  outcome: DayOutcome | undefined
  log: HabitLog | null
  onWrite: (action: LogAction) => void
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const meta = outcome ? OUTCOME_META[outcome] : null
  const label = `${dayLabel(date, today)}: ${meta?.label ?? 'Not logged'}. Edit`
  const act = (action: LogAction) => {
    onWrite(action)
    setOpen(false)
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {children}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-3">
        <p className="mb-2 font-medium text-sm">{dayLabel(date, today)}</p>
        {habit.type === 'numeric' ? (
          <NumericStepper
            habit={habit}
            log={log}
            onSetValue={(value) =>
              onWrite(value > 0 ? { kind: 'set', input: { value } } : { kind: 'clear' })
            }
          />
        ) : (
          <Button
            size="sm"
            className="w-full"
            variant={outcome === 'completed' ? 'outline' : 'default'}
            onClick={() => act({ kind: 'set', input: { status: 'completed' } })}
          >
            <Check /> Done
          </Button>
        )}
        <div className="mt-2 grid grid-cols-3 gap-1">
          <Button
            size="sm"
            variant="ghost"
            className="px-2"
            onClick={() => act({ kind: 'set', input: { status: 'skipped' } })}
          >
            <SkipForward /> Skip
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="px-2"
            onClick={() => act({ kind: 'set', input: { status: 'missed' } })}
          >
            <X /> Missed
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="px-2"
            onClick={() => act({ kind: 'clear' })}
            disabled={!log}
          >
            <Eraser /> Clear
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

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
      <div className="mb-1 grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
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
          const color = meta?.color
          const cell = (
            <span
              className={cn(
                'relative flex aspect-square w-full items-center justify-center rounded-lg border text-xs tabular-nums transition-colors',
                !inMonth && 'opacity-0',
                filled ? 'border-transparent font-medium' : 'border-border',
                outcome === 'missed' && 'text-muted-foreground',
                outcome === 'partial' && 'border-2 border-[var(--viz-warning)]',
                outcome === 'skipped' &&
                  'border-dashed border-[var(--viz-muted)] text-muted-foreground',
                (outcome === 'not_due' || outcome === 'before_start' || outcome === 'future') &&
                  'border-transparent text-muted-foreground/60',
                d === today && 'ring-2 ring-primary ring-offset-1 ring-offset-background'
              )}
              style={
                filled
                  ? { backgroundColor: tint(color, outcome === 'completed' ? 22 : 10) }
                  : undefined
              }
            >
              {n}
              {outcome === 'completed' && (
                <Check
                  className="absolute top-0.5 right-0.5 size-3"
                  style={{ color }}
                  strokeWidth={3}
                  aria-hidden
                />
              )}
              {outcome === 'missed' && (
                <X
                  className="absolute top-0.5 right-0.5 size-3"
                  style={{ color }}
                  strokeWidth={3}
                  aria-hidden
                />
              )}
            </span>
          )
          if (!editable)
            return (
              <div key={d} aria-hidden={!inMonth}>
                {inMonth && cell}
              </div>
            )
          return (
            <DayEditor
              key={d}
              habit={habit}
              date={d}
              today={today}
              outcome={outcome}
              log={logs.get(d) ?? null}
              onWrite={(action) => write(d, action)}
            >
              {cell}
            </DayEditor>
          )
        })}
      </div>
      <ul
        className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"
        aria-label="Legend"
      >
        {(['completed', 'partial', 'skipped', 'missed'] as const).map((o) => (
          <li key={o} className="flex items-center gap-1.5">
            <span
              className={cn(
                'size-2.5 rounded-sm',
                o === 'partial' && 'border-2 border-[var(--viz-warning)]',
                o === 'skipped' && 'border border-dashed border-[var(--viz-muted)]',
                (o === 'completed' || o === 'missed') && 'flex size-3.5 items-center justify-center'
              )}
              style={
                o === 'completed' || o === 'missed'
                  ? {
                      backgroundColor: tint(OUTCOME_META[o].color, 22),
                      color: OUTCOME_META[o].color
                    }
                  : undefined
              }
              aria-hidden
            >
              {o === 'completed' && <Check className="size-2.5" strokeWidth={3} />}
              {o === 'missed' && <X className="size-2.5" strokeWidth={3} />}
            </span>
            {OUTCOME_META[o].label}
          </li>
        ))}
      </ul>
    </div>
  )
}
