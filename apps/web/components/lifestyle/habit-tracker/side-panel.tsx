'use client'

import type { Habit, HabitDayItem } from '@repo/api-client'
import {
  type DayKey,
  dayKeyToLocalDate,
  eachDayKey,
  nextMilestone,
  startOfWeekKey
} from '@repo/core'
import { Button } from '@repo/ui/components/button'
import { CalendarRange, Flame, Pause } from 'lucide-react'
import Link from 'next/link'
import { CardHead, DashCard, Meter } from '@/components/dashboard/shared'
import { activePause, streakLabel } from './habit-display'
import { HabitIcon } from './habit-icon'
import { usePauseHabits } from './use-habit-actions'
import { dayProgress, useHabitDay, useWeekData } from './use-habit-queries'

const SHOWN_STREAKS = 5

function WeekCard({ today }: { today: DayKey }) {
  const { habits, grouped } = useWeekData(startOfWeekKey(today))
  const totals = eachDayKey(startOfWeekKey(today), today).map((d) =>
    dayProgress(habits.data ?? [], grouped, d, today)
  )
  const done = totals.reduce((sum, d) => sum + d.done, 0)
  const total = totals.reduce((sum, d) => sum + d.total, 0)
  const perfect = totals.filter((d) => d.total > 0 && d.done === d.total).length
  if (total === 0) return null
  return (
    <DashCard>
      <CardHead title="This week" icon={CalendarRange} />
      <div className="space-y-2 px-5 pb-5">
        <p className="flex items-baseline justify-between gap-3">
          <span className="text-2xl font-semibold tabular-nums">
            {Math.round((done / total) * 100)}%
          </span>
          <span className="text-xs text-muted-foreground tabular-nums">
            {done} of {total} check-ins
          </span>
        </p>
        <Meter value={done} max={total} color="var(--viz-good)" label="Check-ins this week" />
        <p className="text-xs text-muted-foreground">
          {perfect === 0
            ? 'No full days yet'
            : `${perfect} full day${perfect === 1 ? '' : 's'} so far`}
        </p>
      </div>
    </DashCard>
  )
}

function StreakRow({ item: { habit, streak } }: { item: HabitDayItem }) {
  const next = nextMilestone(streak)
  return (
    <li>
      <Link
        href={`/lifestyle/habit-tracker/${habit.id}`}
        prefetch
        className="flex items-center gap-3 rounded-lg px-2 py-2 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
      >
        <HabitIcon habit={habit} className="size-8 text-base" />
        <span className="min-w-0 flex-1 space-y-1.5">
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate text-sm">{habit.name}</span>
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
              {streak.length} of {next} {streak.unit}
            </span>
          </span>
          <Meter
            value={streak.length}
            max={next}
            color="var(--viz-warning)"
            className="h-1.5"
            label={`${streakLabel(streak)}, next goal ${next}`}
          />
        </span>
      </Link>
    </li>
  )
}

function StreaksCard({ today }: { today: DayKey }) {
  const { data } = useHabitDay(today, today)
  // Days first: a three-week streak is longer than a five-day one.
  const days = ({ streak }: HabitDayItem) => streak.length * (streak.unit === 'weeks' ? 7 : 1)
  const running = (data?.items ?? []).filter((i) => i.streak.length > 0)
  return (
    <DashCard>
      <CardHead title="Streaks" description="On the way to the next goal" icon={Flame} />
      {running.length === 0 ? (
        <p className="px-5 pb-5 text-sm text-muted-foreground">
          Do a habit two days running and it shows up here.
        </p>
      ) : (
        <ul className="px-3 pb-3">
          {running
            .sort((a, b) => days(b) - days(a))
            .slice(0, SHOWN_STREAKS)
            .map((item) => (
              <StreakRow key={item.habit.id} item={item} />
            ))}
        </ul>
      )}
    </DashCard>
  )
}

function PausedCard({ habits, today }: { habits: Habit[]; today: DayKey }) {
  const { resume } = usePauseHabits()
  const paused = habits.flatMap((habit) => {
    const pause = activePause(habit, today)
    return pause ? [{ habit, pause }] : []
  })
  if (paused.length === 0) return null

  const day = (d: DayKey) =>
    dayKeyToLocalDate(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

  return (
    <DashCard>
      <CardHead
        title="On a break"
        description="Streaks are safe"
        icon={Pause}
        action={
          paused.length > 1 && (
            <Button
              variant="ghost"
              size="xs"
              disabled={resume.isPending}
              onClick={() => resume.mutate(paused.map(({ habit }) => habit.id))}
            >
              Resume all
            </Button>
          )
        }
      />
      <ul className="px-5 pb-3">
        {paused.map(({ habit, pause }) => (
          <li key={habit.id} className="flex items-center gap-3 py-1.5">
            <HabitIcon habit={habit} className="size-8 text-base" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm">{habit.name}</span>
              <span className="text-xs text-muted-foreground">
                {pause.from > today
                  ? `From ${day(pause.from)}`
                  : pause.to
                    ? `Until ${day(pause.to)}`
                    : 'Until you resume'}
              </span>
            </span>
            <Button
              variant="outline"
              size="xs"
              disabled={resume.isPending}
              onClick={() => resume.mutate([habit.id])}
            >
              Resume
            </Button>
          </li>
        ))}
      </ul>
    </DashCard>
  )
}

export function SidePanel({ habits, today }: { habits: Habit[]; today: DayKey }) {
  return (
    <aside className="grid content-start gap-4">
      <PausedCard habits={habits} today={today} />
      <WeekCard today={today} />
      <StreaksCard today={today} />
    </aside>
  )
}
