'use client'

import type { Habit } from '@repo/api-client'
import {
  addDaysKey,
  type DayKey,
  type DayOutcome,
  dayKeyToLocalDate,
  eachDayKey,
  type HabitLogLike,
  isSatisfied,
  outcomeOn,
  weeklyProgress
} from '@repo/core'
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/components/popover'
import { cn } from '@repo/ui/lib/utils'
import { Check, SkipForward, X } from 'lucide-react'
import Link from 'next/link'
import type React from 'react'
import { useRef } from 'react'
import { formatAmount, OUTCOME_META } from './habit-display'
import { HabitIcon } from './habit-row'
import { NumericStepper } from './numeric-stepper'
import { type LogAction, useHabitLog } from './use-habit-actions'
import type { LogsByHabit } from './use-habit-queries'

const EMPTY = new Map<DayKey, HabitLogLike>()

function CellGlyph({
  outcome,
  habit,
  log
}: {
  outcome: DayOutcome
  habit: Habit
  log?: HabitLogLike
}) {
  const base = 'flex size-8 items-center justify-center rounded-full border-2 transition-colors'
  if (outcome === 'completed') {
    return (
      <span
        className={cn(base, 'border-transparent text-white')}
        style={{ backgroundColor: OUTCOME_META.completed.color }}
      >
        <Check className="size-4" strokeWidth={3} />
      </span>
    )
  }
  if (outcome === 'partial') {
    return (
      <span
        className={cn(base, 'font-semibold text-[10px] tabular-nums')}
        style={{ borderColor: OUTCOME_META.partial.color }}
      >
        {formatAmount(log?.value ?? 0)}
      </span>
    )
  }
  if (outcome === 'skipped')
    return (
      <span className={cn(base, 'border-dashed border-[var(--viz-muted)] text-[var(--viz-muted)]')}>
        <SkipForward className="size-3.5" />
      </span>
    )
  if (outcome === 'missed')
    return (
      <span className={cn(base, 'border-[var(--viz-critical)] text-[var(--viz-critical)]')}>
        <X className="size-4" />
      </span>
    )
  if (outcome === 'not_due')
    return (
      <span className={cn(base, 'border-transparent')}>
        <span className="size-1.5 rounded-full bg-muted-foreground/30" />
      </span>
    )
  if (outcome === 'future' || outcome === 'before_start')
    return <span className={cn(base, 'border-transparent')} />
  return (
    <span
      className={cn(base, 'border-glass-border', habit.type === 'numeric' && 'border-dashed')}
    />
  )
}

function WeekRow({
  habit,
  days,
  today,
  logs,
  rowIndex,
  entryCol,
  focusCell
}: {
  habit: Habit
  days: DayKey[]
  today: DayKey
  logs: Map<DayKey, HabitLogLike>
  rowIndex: number
  /** The one cell reachable with Tab (roving tabindex); arrows move from there. */
  entryCol: number | null
  focusCell: (row: number, col: number) => void
}) {
  const mutation = useHabitLog(habit)
  const write = (date: DayKey, action: LogAction) => mutation.mutate({ date, today, action })
  const weekStart = days[0]!
  const weekly =
    habit.frequencyType === 'times_per_week' ? weeklyProgress(habit, logs, weekStart, today) : null
  const dueDone = days.reduce(
    (acc, d) => {
      const o = outcomeOn(habit, logs, d, today)
      if (o === 'completed') acc.done++
      // Today counts as due while it's open (pending or in progress), matching the Today tab.
      if (o === 'completed' || o === 'missed' || o === 'partial' || o === 'pending') acc.due++
      return acc
    },
    { done: 0, due: 0 }
  )

  const onKeyDown = (e: React.KeyboardEvent, col: number) => {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0]
    }
    const m = moves[e.key]
    if (!m) return
    e.preventDefault()
    focusCell(rowIndex + m[0], col + m[1])
  }

  return (
    <tr className="border-t border-glass-border/60">
      <th
        scope="row"
        className="sticky left-0 z-10 bg-card/95 py-2 pr-2 pl-3 text-left font-normal backdrop-blur-sm"
      >
        <Link
          href={`/lifestyle/habit-tracker/${habit.id}`}
          className="flex min-w-0 items-center gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <HabitIcon habit={habit} className="size-8 text-base" />
          <span className="max-w-[9rem] truncate text-sm">{habit.name}</span>
        </Link>
      </th>
      {days.map((d, col) => {
        const log = logs.get(d)
        const outcome = outcomeOn(habit, logs, d, today)
        const disabled = outcome === 'future' || outcome === 'before_start'
        const label = `${habit.name}, ${dayKeyToLocalDate(d).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}: ${OUTCOME_META[outcome].label}`
        const cellProps = {
          'data-cell': `${rowIndex}:${col}`,
          'aria-label': label,
          title: label,
          disabled,
          tabIndex: col === entryCol ? 0 : -1,
          onKeyDown: (e: React.KeyboardEvent) => onKeyDown(e, col),
          className: cn(
            'mx-auto flex size-11 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default',
            d === today && 'bg-primary/5'
          )
        }
        return (
          <td key={d} className="px-0.5 py-1 text-center">
            {habit.type === 'numeric' && !disabled ? (
              <Popover>
                <PopoverTrigger asChild>
                  <button type="button" {...cellProps}>
                    <CellGlyph outcome={outcome} habit={habit} log={log} />
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-3">
                  <p className="mb-2 text-xs text-muted-foreground">{label}</p>
                  <NumericStepper
                    habit={habit}
                    log={
                      log
                        ? {
                            ...log,
                            habitId: habit.id,
                            note: null,
                            updatedAt: '',
                            value: log.value ?? null
                          }
                        : null
                    }
                    onSetValue={(value) =>
                      write(d, value > 0 ? { kind: 'set', input: { value } } : { kind: 'clear' })
                    }
                  />
                </PopoverContent>
              </Popover>
            ) : (
              <button
                type="button"
                {...cellProps}
                aria-pressed={outcome === 'completed'}
                onClick={() =>
                  write(
                    d,
                    isSatisfied(habit, log)
                      ? { kind: 'clear' }
                      : { kind: 'set', input: { status: 'completed' } }
                  )
                }
              >
                <CellGlyph outcome={outcome} habit={habit} log={log} />
              </button>
            )}
          </td>
        )
      })}
      <td className="px-3 text-right text-xs text-muted-foreground tabular-nums">
        {weekly ? `${weekly.done}/${weekly.target}` : `${dueDone.done}/${dueDone.due}`}
      </td>
    </tr>
  )
}

/** Habits × the seven days of a week. Tap any past cell to backfill; arrow keys move around. */
export function WeekGrid({
  weekStart,
  today,
  habits,
  logs
}: {
  weekStart: DayKey
  today: DayKey
  habits: Habit[]
  logs: LogsByHabit
}) {
  const days = eachDayKey(weekStart, addDaysKey(weekStart, 6))
  const tableRef = useRef<HTMLTableElement>(null)
  const visible = habits.filter((h) => h.startDate <= days[6]!)
  const todayCol = days.indexOf(today)
  const entryCol = todayCol === -1 ? 6 : todayCol

  const focusCell = (row: number, col: number) => {
    const r = Math.max(0, Math.min(visible.length - 1, row))
    const c = Math.max(0, Math.min(6, col))
    tableRef.current?.querySelector<HTMLButtonElement>(`[data-cell="${r}:${c}"]`)?.focus()
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-glass-border bg-card/70 backdrop-blur-sm">
      <table ref={tableRef} className="w-full min-w-[34rem] border-collapse">
        <caption className="sr-only">
          Habit check-ins for the week of {weekStart}. Use arrow keys to move between days and
          habits.
        </caption>
        <thead>
          <tr>
            <th
              scope="col"
              className="sticky left-0 z-10 bg-card/95 py-2 pl-3 text-left font-medium text-xs text-muted-foreground backdrop-blur-sm"
            >
              Habit
            </th>
            {days.map((d) => {
              const date = dayKeyToLocalDate(d)
              return (
                <th
                  key={d}
                  scope="col"
                  className={cn(
                    'px-0.5 py-2 text-center font-medium text-xs',
                    d === today ? 'text-primary' : 'text-muted-foreground'
                  )}
                >
                  <span className="block">
                    {date.toLocaleDateString(undefined, { weekday: 'short' })}
                  </span>
                  <span className="block tabular-nums">{date.getDate()}</span>
                </th>
              )
            })}
            <th scope="col" className="px-3 text-right font-medium text-xs text-muted-foreground">
              Week
            </th>
          </tr>
        </thead>
        <tbody>
          {visible.map((habit, i) => (
            <WeekRow
              key={habit.id}
              habit={habit}
              days={days}
              today={today}
              logs={logs.get(habit.id) ?? EMPTY}
              rowIndex={i}
              entryCol={i === 0 ? entryCol : null}
              focusCell={focusCell}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}
