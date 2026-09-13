'use client'

import type { Habit, HabitDayItem } from '@repo/api-client'
import type { DayKey } from '@repo/core'
import { Button } from '@repo/ui/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@repo/ui/components/dropdown-menu'
import { cn } from '@repo/ui/lib/utils'
import {
  Archive,
  Check,
  Eraser,
  Flame,
  History,
  MoreHorizontal,
  Pencil,
  SkipForward,
  StickyNote,
  X
} from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { HabitCheck } from './habit-check'
import {
  dayLabel,
  formatAmount,
  frequencyLabel,
  habitColor,
  isItemDone,
  streakLabel
} from './habit-display'
import { HabitNoteDialog } from './habit-note-dialog'
import { NumericStepper } from './numeric-stepper'
import { type LogAction, useArchiveHabit, useHabitLog } from './use-habit-actions'

export function HabitIcon({
  habit,
  className
}: {
  habit: Pick<Habit, 'icon' | 'name' | 'color'>
  className?: string
}) {
  const color = habitColor(habit)
  return (
    <span
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-xl text-lg',
        color.soft,
        className
      )}
      aria-hidden
    >
      {habit.icon || (
        <span className={cn('font-semibold text-sm', color.text)}>
          {habit.name.slice(0, 1).toUpperCase()}
        </span>
      )}
    </span>
  )
}

function Meta({ item }: { item: HabitDayItem }) {
  const { habit, weekly, log } = item
  const parts: string[] = []
  if (weekly)
    parts.push(
      weekly.state === 'met'
        ? `Done for the week (${weekly.done}/${weekly.target})`
        : `${weekly.done}/${weekly.target} this week`
    )
  else parts.push(frequencyLabel(habit))
  if (habit.type === 'numeric') {
    parts.push(`${formatAmount(log?.value ?? 0)}/${formatAmount(habit.targetValue, habit.unit)}`)
  }
  return (
    <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
      <span className="truncate">{parts.join(' · ')}</span>
      {log?.note && <StickyNote className="size-3 shrink-0" aria-label="Has a note" />}
    </span>
  )
}

export function HabitRow({
  item,
  date,
  today,
  onEdit
}: {
  item: HabitDayItem
  date: DayKey
  today: DayKey
  onEdit: (habit: Habit) => void
}) {
  const { habit, log, outcome, streak } = item
  const logMutation = useHabitLog(habit)
  const { archive } = useArchiveHabit()
  const [noteOpen, setNoteOpen] = useState(false)
  const write = (action: LogAction) => logMutation.mutate({ date, today, action })
  const day = dayLabel(date, today).toLowerCase()
  const done = isItemDone(item)

  return (
    <li
      className={cn(
        'flex items-center gap-2 rounded-2xl border border-glass-border bg-card/70 py-2 pr-1.5 pl-2 shadow-sm backdrop-blur-sm transition-colors sm:gap-3 sm:pl-3',
        done && 'bg-[color-mix(in_srgb,var(--viz-good)_7%,var(--card))]'
      )}
    >
      <Link
        href={`/lifestyle/habit-tracker/${habit.id}`}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <HabitIcon habit={habit} />
        <span className="grid min-w-0 gap-0.5">
          <span className={cn('truncate font-medium text-sm', done && 'text-muted-foreground')}>
            {habit.name}
          </span>
          <Meta item={item} />
        </span>
      </Link>

      {streak.length > 0 && (
        <span
          className="hidden shrink-0 items-center gap-0.5 font-medium text-xs tabular-nums sm:flex"
          style={{ color: 'var(--viz-warning)' }}
          title={streakLabel(streak)}
        >
          <Flame className="size-3.5" aria-hidden />
          {streak.length}
          <span className="sr-only">{streakLabel(streak)}</span>
        </span>
      )}

      {habit.type === 'numeric' && outcome !== 'skipped' && outcome !== 'missed' ? (
        <NumericStepper
          habit={habit}
          log={log}
          onSetValue={(value) =>
            write(value > 0 ? { kind: 'set', input: { value } } : { kind: 'clear' })
          }
        />
      ) : (
        <HabitCheck
          outcome={outcome}
          name={habit.name}
          onToggle={() =>
            write(
              outcome === 'completed'
                ? { kind: 'clear' }
                : { kind: 'set', input: { status: 'completed' } }
            )
          }
        />
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-9 shrink-0 rounded-full"
            aria-label={`More actions for ${habit.name}`}
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          {outcome !== 'completed' && (
            <DropdownMenuItem
              onSelect={() => write({ kind: 'set', input: { status: 'completed' } })}
            >
              <Check /> Mark done
            </DropdownMenuItem>
          )}
          {outcome !== 'skipped' && (
            <DropdownMenuItem onSelect={() => write({ kind: 'set', input: { status: 'skipped' } })}>
              <SkipForward /> Skip {day}
            </DropdownMenuItem>
          )}
          {outcome !== 'missed' && (
            <DropdownMenuItem onSelect={() => write({ kind: 'set', input: { status: 'missed' } })}>
              <X /> Mark missed
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => setNoteOpen(true)}>
            <StickyNote /> {log?.note ? 'Edit note…' : 'Add note…'}
          </DropdownMenuItem>
          {log && (
            <DropdownMenuItem onSelect={() => write({ kind: 'clear' })}>
              <Eraser /> Clear {day}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href={`/lifestyle/habit-tracker/${habit.id}`}>
              <History /> History & stats
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onEdit(habit)}>
            <Pencil /> Edit habit
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => archive.mutate(habit)}>
            <Archive /> Archive
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <HabitNoteDialog
        habit={habit}
        log={log}
        date={date}
        today={today}
        open={noteOpen}
        onOpenChange={setNoteOpen}
        onSave={(input) => write({ kind: 'set', input })}
      />
    </li>
  )
}
