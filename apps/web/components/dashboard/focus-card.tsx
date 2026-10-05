'use client'

import type { DashboardData } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Skeleton } from '@repo/ui/components/skeleton'
import { cn } from '@repo/ui/lib/utils'
import { Play, Timer } from 'lucide-react'
import Link from 'next/link'
import { CardError, CardHead, DashCard, formatDayLabel, formatMinutes, Meter } from './shared'

const DAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

function dayInitial(isoDate: string) {
  const [year, month, day] = isoDate.split('-').map(Number)
  const date = new Date(year ?? 2000, (month ?? 1) - 1, day ?? 1)
  return DAY_INITIALS[date.getDay()] ?? ''
}

export function FocusCard({
  data,
  loading,
  error,
  onRetry
}: {
  data?: DashboardData
  loading: boolean
  error: boolean
  onRetry: () => void
}) {
  const focus = data?.focus
  const week = focus?.last7Days ?? []
  const peak = Math.max(...week.map((entry) => entry.minutes), 1)
  const todayKey = new Date().toLocaleDateString('en-CA')

  return (
    <DashCard className="min-h-[300px]">
      <CardHead
        title="Focus"
        description={
          focus
            ? `${focus.todayPomodoros} pomodoro${focus.todayPomodoros === 1 ? '' : 's'} today · ${formatMinutes(focus.weekMinutes)} this week`
            : error
              ? 'Focus data unavailable'
              : 'Loading focus sessions…'
        }
        icon={Timer}
        action={
          <Button size="xs" asChild>
            <Link href="/productivity/focus">
              <Play aria-hidden /> Start
            </Link>
          </Button>
        }
      />

      {error ? (
        <CardError onRetry={onRetry} />
      ) : loading || !focus ? (
        <div className="space-y-3 px-5 pb-5">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-2 w-full rounded-full" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-4 px-5 pb-5">
          <div>
            <span className="font-semibold text-3xl leading-none tabular-nums">
              {formatMinutes(focus.todayMinutes)}
            </span>
            <span className="ml-2 text-muted-foreground text-xs">focused today</span>
          </div>

          <div>
            <Meter
              value={focus.todayMinutes}
              max={focus.dailyGoalMinutes}
              color="var(--viz-2)"
              label="Daily focus goal"
            />
            <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
              {Math.min(
                100,
                Math.round((focus.todayMinutes / Math.max(focus.dailyGoalMinutes, 1)) * 100)
              )}
              % of a {formatMinutes(focus.dailyGoalMinutes)} goal
            </p>
          </div>

          {/* Last seven days: columns from a single baseline, today emphasised. */}
          <div className="mt-auto">
            <span className="mb-2 block text-muted-foreground text-xs">Last 7 days</span>
            <div className="flex h-24 items-end gap-1.5">
              {week.map((entry) => {
                const isToday = entry.date === todayKey
                const height = entry.minutes > 0 ? Math.max(6, (entry.minutes / peak) * 100) : 2
                return (
                  <div
                    key={entry.date}
                    className="group flex flex-1 flex-col items-center justify-end gap-1.5"
                    title={`${formatDayLabel(entry.date)}: ${formatMinutes(entry.minutes)}`}
                  >
                    <span
                      className={cn(
                        'w-full max-w-6 rounded-t-[4px] transition-[height] duration-500 ease-out'
                      )}
                      style={{
                        height: `${height}%`,
                        backgroundColor: isToday ? 'var(--viz-2)' : 'var(--viz-muted)'
                      }}
                    />
                    <span
                      className={cn(
                        'text-xs',
                        isToday ? 'font-semibold text-foreground' : 'text-muted-foreground'
                      )}
                    >
                      {dayInitial(entry.date)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </DashCard>
  )
}
