'use client'

import type { Habit, HabitDay, HabitDayItem } from '@repo/api-client'
import { HABIT_TIME_OF_DAY_LABELS, HABIT_TIMES_OF_DAY } from '@repo/core'
import { Button } from '@repo/ui/components/button'
import { Skeleton } from '@repo/ui/components/skeleton'
import { EmptyState, ErrorState } from '@repo/ui/components/state'
import { CalendarOff, CheckCheck, Sprout } from 'lucide-react'
import { dayLabel } from './habit-display'
import { HabitRow } from './habit-row'

export function TodayListSkeleton() {
  return (
    <div className="grid gap-2" role="status" aria-busy>
      <span className="sr-only">Loading habits</span>
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-16 w-full rounded-xl" />
      ))}
    </div>
  )
}

export function TodayList({
  day,
  items,
  hasHabits,
  onEdit,
  onCreate
}: {
  day: HabitDay
  /** The day's habits after filtering. */
  items: HabitDayItem[]
  hasHabits: boolean
  onEdit: (habit: Habit) => void
  onCreate: () => void
}) {
  const { date, today } = day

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

  if (day.items.length === 0) {
    return (
      <EmptyState
        icon={CalendarOff}
        title={`Nothing scheduled for ${dayLabel(date, today).toLowerCase()}`}
        className="rounded-xl border border-dashed"
      />
    )
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={CheckCheck}
        title="Nothing left here"
        className="rounded-xl border border-dashed"
      />
    )
  }

  return (
    <div className="grid gap-5">
      {HABIT_TIMES_OF_DAY.map((time) => {
        const group = items.filter((i) => i.habit.timeOfDay === time)
        if (group.length === 0) return null
        return (
          <section key={time} aria-labelledby={`group-${time}`} className="grid gap-2">
            <h3 id={`group-${time}`} className="px-1 font-medium text-muted-foreground text-xs">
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
