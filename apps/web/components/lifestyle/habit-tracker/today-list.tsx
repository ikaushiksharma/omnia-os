'use client'

import type { Habit, HabitDay } from '@repo/api-client'
import { HABIT_TIME_OF_DAY_LABELS, HABIT_TIMES_OF_DAY } from '@repo/core'
import { Button } from '@repo/ui/components/button'
import { Progress } from '@repo/ui/components/progress'
import { Skeleton } from '@repo/ui/components/skeleton'
import { CalendarOff, PartyPopper, RefreshCw, Sprout } from 'lucide-react'
import { dayLabel } from './habit-display'
import { HabitRow } from './habit-row'

export function TodayListSkeleton() {
  return (
    <div className="grid gap-2" role="status" aria-busy>
      <span className="sr-only">Loading habits…</span>
      <Skeleton className="mb-2 h-12 w-full rounded-2xl" />
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-[62px] w-full rounded-2xl" />
      ))}
    </div>
  )
}

export function TodayList({
  day,
  hasHabits,
  onEdit,
  onCreate
}: {
  day: HabitDay
  hasHabits: boolean
  onEdit: (habit: Habit) => void
  onCreate: () => void
}) {
  const { items, summary, date, today } = day
  const isToday = date === today

  if (!hasHabits) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-glass-border px-6 py-14 text-center">
        <Sprout className="size-9 text-muted-foreground/50" />
        <div>
          <p className="font-medium">Build your first habit</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Start small — one habit you can do even on a bad day.
          </p>
        </div>
        <Button onClick={onCreate}>Create a habit</Button>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-glass-border px-6 py-12 text-center">
        <CalendarOff className="size-8 text-muted-foreground/50" />
        <p className="text-sm text-muted-foreground">
          Nothing is scheduled for {dayLabel(date, today).toLowerCase()}.
        </p>
      </div>
    )
  }

  const pct = summary.total ? Math.round((summary.done / summary.total) * 100) : 0
  const allDone = summary.total > 0 && summary.done === summary.total

  return (
    <div className="grid gap-5">
      <div
        className="rounded-2xl border border-glass-border bg-card/70 p-4 backdrop-blur-sm"
        aria-live="polite"
      >
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <p className="font-medium text-sm">
            {allDone ? (
              <span className="inline-flex items-center gap-1.5">
                <PartyPopper className="size-4" style={{ color: 'var(--viz-good)' }} aria-hidden />
                {isToday ? 'All done for today' : 'Everything was done'}
              </span>
            ) : (
              `${summary.done} of ${summary.total} done`
            )}
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {isToday && summary.remaining > 0 ? `${summary.remaining} left` : `${pct}%`}
          </p>
        </div>
        <Progress
          value={pct}
          indicatorClassName="bg-[var(--viz-good)]"
          aria-label={`${pct}% complete`}
        />
      </div>

      {HABIT_TIMES_OF_DAY.map((time) => {
        const group = items.filter((i) => i.habit.timeOfDay === time)
        if (group.length === 0) return null
        return (
          <section key={time} aria-labelledby={`group-${time}`} className="grid gap-2">
            <h3
              id={`group-${time}`}
              className="px-1 font-semibold text-muted-foreground text-xs uppercase tracking-wider"
            >
              {HABIT_TIME_OF_DAY_LABELS[time]}
            </h3>
            <ul className="grid gap-2">
              {group.map((item) => (
                <HabitRow
                  key={item.habit.id}
                  item={item}
                  date={date}
                  today={today}
                  onEdit={onEdit}
                />
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

export function LoadError({ onRetry, what }: { onRetry: () => void; what: string }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-2xl border border-glass-border px-6 py-12 text-center"
    >
      <p className="text-sm text-muted-foreground">Couldn’t load {what}.</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RefreshCw /> Try again
      </Button>
    </div>
  )
}
