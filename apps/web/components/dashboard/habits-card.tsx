'use client'

import type { DashboardData, HabitDayItem } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Skeleton } from '@repo/ui/components/skeleton'
import { cn } from '@repo/ui/lib/utils'
import { ArrowRight, Flame, Repeat2, Sprout } from 'lucide-react'
import Link from 'next/link'
import { HabitCheck } from '@/components/lifestyle/habit-tracker/habit-check'
import {
  formatAmount,
  frequencyLabel,
  isItemDone,
  streakLabel
} from '@/components/lifestyle/habit-tracker/habit-display'
import { HabitIcon } from '@/components/lifestyle/habit-tracker/habit-row'
import { NumericStepper } from '@/components/lifestyle/habit-tracker/numeric-stepper'
import { type LogAction, useHabitLog } from '@/components/lifestyle/habit-tracker/use-habit-actions'
import { CardError, CardHead, DashCard, EmptyState, STATUS_COLOR } from './shared'

/** A ring meter: one ratio against a limit, track is a lighter step of the fill. */
function RingMeter({
  value,
  max,
  size = 56,
  color = 'var(--viz-3)'
}: {
  value: number
  max: number
  size?: number
  color?: string
}) {
  const stroke = 6
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const ratio = max > 0 ? Math.min(1, value / max) : 0

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <title>Habit completion</title>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--viz-seq-0)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - ratio)}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-semibold text-xs tabular-nums">
        {value}/{max}
      </span>
    </div>
  )
}

function HabitRow({ item, date }: { item: HabitDayItem; date: string }) {
  const { habit, outcome, streak, log } = item
  const mutation = useHabitLog(habit)
  const write = (action: LogAction) => mutation.mutate({ date, today: date, action })
  const done = isItemDone(item)

  return (
    <li className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted">
      <Link
        href={`/lifestyle/habit-tracker/${habit.id}`}
        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <HabitIcon habit={habit} className="size-8 text-base" />
        <span className="min-w-0">
          <span className={cn('block truncate text-sm', done && 'text-muted-foreground')}>
            {habit.name}
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            {item.weekly
              ? `${item.weekly.done}/${item.weekly.target} this week`
              : habit.type === 'numeric'
                ? `${formatAmount(log?.value ?? 0)}/${formatAmount(habit.targetValue, habit.unit)}`
                : frequencyLabel(habit)}
          </span>
        </span>
      </Link>

      {streak.length > 0 && (
        <span
          className="flex shrink-0 items-center gap-0.5 text-xs tabular-nums"
          style={{ color: STATUS_COLOR.warning }}
          title={streakLabel(streak)}
        >
          <Flame className="size-3" aria-hidden />
          {streak.length}
        </span>
      )}

      {habit.type === 'numeric' && outcome !== 'skipped' && outcome !== 'missed' ? (
        <NumericStepper
          habit={habit}
          log={log}
          compact
          onSetValue={(value) =>
            write(value > 0 ? { kind: 'set', input: { value } } : { kind: 'clear' })
          }
        />
      ) : (
        <HabitCheck
          size="sm"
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
    </li>
  )
}

export function HabitsCard({
  habits,
  loading,
  error,
  onRetry
}: {
  habits?: DashboardData['habits']
  loading: boolean
  error: boolean
  onRetry: () => void
}) {
  const items = habits?.items ?? []

  return (
    <DashCard className="min-h-[300px]">
      <CardHead
        title="Habits today"
        description={
          habits
            ? `${habits.completedToday} of ${habits.dueToday} done`
            : error
              ? 'Habits unavailable'
              : 'Loading habits…'
        }
        icon={Repeat2}
        action={
          <Button variant="ghost" size="xs" asChild>
            <Link href="/lifestyle/habit-tracker">
              All <ArrowRight aria-hidden />
            </Link>
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-2 px-5 pb-5">
          {['a', 'b', 'c'].map((key) => (
            <Skeleton key={key} className="h-10 w-full rounded-lg" />
          ))}
        </div>
      ) : error ? (
        <CardError onRetry={onRetry} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Sprout}
          message="No habits scheduled today."
          action={
            <Button variant="outline" size="sm" asChild>
              <Link href="/lifestyle/habit-tracker">Build a habit</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="flex items-center gap-4 px-5 pb-3">
            <RingMeter value={habits?.completedToday ?? 0} max={habits?.dueToday ?? 0} />
            <p className="text-muted-foreground text-xs">
              {habits && habits.completedToday >= habits.dueToday
                ? 'Every habit logged today. Nice.'
                : `${(habits?.dueToday ?? 0) - (habits?.completedToday ?? 0)} left. Tap one to check it off.`}
            </p>
          </div>
          <ul className="flex-1 space-y-0.5 px-2 pb-4">
            {items.map((item) => (
              <HabitRow key={item.habit.id} item={item} date={habits?.date ?? ''} />
            ))}
          </ul>
        </>
      )}
    </DashCard>
  )
}
