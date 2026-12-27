'use client'

import type { DashboardData } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Skeleton } from '@repo/ui/components/skeleton'
import { ArrowRight, Play, Timer } from 'lucide-react'
import Link from 'next/link'
import { useFocus } from '@/components/productivity/focus/focus-provider'
import { WeekBars } from '@/components/productivity/focus/week-bars'
import { useToday } from '@/lib/hooks/use-today'
import { CardError, CardHead, DashCard, formatMinutes, Meter } from './shared'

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
  const today = useToday()
  const { timer, settings, start } = useFocus()
  const focus = data?.focus

  return (
    <DashCard>
      <CardHead
        title="Focus"
        description={focus && `${formatMinutes(focus.weekMinutes)} this week`}
        icon={Timer}
        action={
          timer ? (
            <Button variant="ghost" size="xs" asChild>
              <Link href="/productivity/focus">
                Open <ArrowRight aria-hidden />
              </Link>
            </Button>
          ) : (
            <Button size="xs" onClick={() => start('work', null)}>
              <Play aria-hidden /> Start
            </Button>
          )
        }
      />
      {error ? (
        <CardError onRetry={onRetry} />
      ) : loading || !focus ? (
        <div className="px-5 pb-5">
          <Skeleton className="h-40 rounded-lg" />
        </div>
      ) : (
        <div className="space-y-4 px-5 pb-5">
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-2xl font-semibold tabular-nums">
                {formatMinutes(focus.todayMinutes)}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                Goal {formatMinutes(settings.dailyGoal)}
              </span>
            </div>
            <Meter
              value={focus.todayMinutes}
              max={settings.dailyGoal}
              color="var(--viz-2)"
              label="Daily focus goal"
            />
          </div>
          <WeekBars days={focus.last7Days} today={today} className="h-24" />
        </div>
      )}
    </DashCard>
  )
}
