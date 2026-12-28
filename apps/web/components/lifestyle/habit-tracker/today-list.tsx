'use client'

import type { Habit, HabitDay, HabitDayItem } from '@repo/api-client'
import { HABIT_TIME_OF_DAY_LABELS, HABIT_TIMES_OF_DAY, type HabitTimeOfDay } from '@repo/core'
import { Button } from '@repo/ui/components/button'
import { Skeleton } from '@repo/ui/components/skeleton'
import { EmptyState, ErrorState } from '@repo/ui/components/state'
import { CalendarOff, CheckCheck, Sprout } from 'lucide-react'
import { useListMotion } from '@/lib/hooks/use-list-motion'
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

function Group({
  time,
  items,
  day,
  onEdit
}: {
  time: HabitTimeOfDay
  items: HabitDayItem[]
  day: HabitDay
  onEdit: (habit: Habit) => void
}) {
  const list = useListMotion<HTMLUListElement>(items.length)
  return (
    <section aria-labelledby={`group-${time}`} className="grid gap-2">
      <h3 id={`group-${time}`} className="px-1 font-medium text-muted-foreground text-xs">
        {HABIT_TIME_OF_DAY_LABELS[time]}
      </h3>
      <ul ref={list} className="grid gap-2">
        {items.map((item) => (
          <HabitRow
            key={item.habit.id}
            item={item}
            date={day.date}
            today={day.today}
            onEdit={onEdit}
          />
        ))}
      </ul>
    </section>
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
        return <Group key={time} time={time} items={group} day={day} onEdit={onEdit} />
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
