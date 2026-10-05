'use client'

import type { Habit, HabitDay } from '@repo/api-client'
import { HABIT_TIME_OF_DAY_LABELS, HABIT_TIMES_OF_DAY } from '@repo/core'
import { Button } from '@repo/ui/components/button'
import { Progress } from '@repo/ui/components/progress'
import { Skeleton } from '@repo/ui/components/skeleton'
import { EmptyState, ErrorState } from '@repo/ui/components/state'
import { CalendarOff, PartyPopper, Sprout } from 'lucide-react'
import { dayLabel } from './habit-display'
import { HabitRow } from './habit-row'

export function TodayListSkeleton() {
  return (
    <div className="grid gap-2" role="status" aria-busy>
      <span className="sr-only">Loading habits</span>
      <Skeleton className="mb-2 h-12 w-full rounded-xl" />
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-[62px] w-full rounded-xl" />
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
      <EmptyState
        icon={Sprout}
        title="Build your first habit"
        description="Start small. Pick one habit you can do even on a bad day."
        action={<Button onClick={onCreate}>Create a habit</Button>}
        className="rounded-xl border border-dashed"
      />
    )
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={CalendarOff}
        title={`Nothing scheduled for ${dayLabel(date, today).toLowerCase()}`}
        className="rounded-xl border border-dashed"
      />
    )
  }

  const pct = summary.total ? Math.round((summary.done / summary.total) * 100) : 0
  const allDone = summary.total > 0 && summary.done === summary.total

  return (
    <div className="grid gap-5">
      <div className="rounded-xl border bg-card p-4" aria-live="polite">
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
    <ErrorState
      title={`Couldn't load ${what}`}
      onRetry={onRetry}
      className="rounded-xl border bg-card"
    />
  )
}
