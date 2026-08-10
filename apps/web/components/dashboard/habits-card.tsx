'use client'

import type { DashboardData, DashboardHabit } from '@repo/api-client'
import { habitsApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Skeleton } from '@repo/ui/components/skeleton'
import { cn } from '@repo/ui/lib/utils'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Check, Flame, Repeat2, Sprout } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'
import { CardHead, DashCard, EmptyState, STATUS_COLOR } from './shared'

/** A ring meter — one ratio against a limit, track is a lighter step of the fill. */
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

function HabitRow({ habit }: { habit: DashboardHabit }) {
  const queryClient = useQueryClient()
  const isDone = habit.status === 'completed'

  const log = useMutation({
    mutationFn: () =>
      habitsApi.logHabit(habit.id, {
        date: new Date().toLocaleDateString('en-CA'),
        status: isDone ? 'failed' : 'completed',
        ...(habit.type === 'numeric' && !isDone ? { value: habit.targetValue ?? 1 } : {})
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['habits'] })
    },
    onError: () => toast.error('Could not update that habit')
  })

  return (
    <li className="group flex items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-accent/50">
      <button
        type="button"
        onClick={() => log.mutate()}
        disabled={log.isPending}
        aria-pressed={isDone}
        aria-label={`${isDone ? 'Undo' : 'Complete'} ${habit.name}`}
        className={cn(
          'flex size-6 shrink-0 items-center justify-center rounded-full border transition-all',
          isDone
            ? 'border-transparent text-white'
            : 'border-glass-border text-transparent hover:border-[var(--viz-good)] hover:text-[var(--viz-good)]'
        )}
        style={isDone ? { backgroundColor: STATUS_COLOR.good } : undefined}
      >
        <Check className="size-3.5" />
      </button>

      <div className="min-w-0 flex-1">
        <p className={cn('truncate text-sm', isDone && 'text-muted-foreground line-through')}>
          {habit.name}
        </p>
        <p className="truncate text-[11px] text-muted-foreground capitalize">
          {habit.timeOfDay}
          {habit.weeklyTarget
            ? ` · ${habit.doneThisWeek}/${habit.weeklyTarget} this week`
            : habit.targetValue
              ? ` · target ${habit.targetValue}`
              : ''}
        </p>
      </div>

      {habit.streak > 0 && (
        <span
          className="flex shrink-0 items-center gap-1 text-[11px] tabular-nums"
          style={{ color: STATUS_COLOR.warning }}
          title={`${habit.streak} day streak`}
        >
          <Flame className="size-3" />
          {habit.streak}
        </span>
      )}
    </li>
  )
}

export function HabitsCard({
  habits,
  loading
}: {
  habits?: DashboardData['habits']
  loading: boolean
}) {
  const items = habits?.items ?? []

  return (
    <DashCard className="min-h-[300px]">
      <CardHead
        title="Habits today"
        description={
          habits ? `${habits.completedToday} of ${habits.dueToday} done` : 'Loading habits…'
        }
        icon={Repeat2}
        action={
          <Button variant="ghost" size="sm" asChild className="h-7 px-2 text-xs">
            <Link href="/lifestyle/habit-tracker/dashboard">
              All <ArrowRight className="size-3" />
            </Link>
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-2 px-5 pb-5">
          {['a', 'b', 'c'].map((key) => (
            <Skeleton key={key} className="h-10 w-full rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Sprout}
          message="No habits scheduled today."
          action={
            <Button variant="outline" size="sm" asChild className="mt-1 h-8 rounded-lg text-xs">
              <Link href="/lifestyle/habit-tracker/dashboard">Build a habit</Link>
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
                : `${(habits?.dueToday ?? 0) - (habits?.completedToday ?? 0)} left to log — tap a circle to check one off.`}
            </p>
          </div>
          <ul className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-4">
            {items.map((habit) => (
              <HabitRow key={habit.id} habit={habit} />
            ))}
          </ul>
        </>
      )}
    </DashCard>
  )
}
