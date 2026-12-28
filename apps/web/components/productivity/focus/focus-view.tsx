'use client'

import { toDayKey } from '@repo/core'
import { Button } from '@repo/ui/components/button'
import { Skeleton } from '@repo/ui/components/skeleton'
import { EmptyState, ErrorState } from '@repo/ui/components/state'
import { History, Play, Sun, Target } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { formatMinutes, Meter } from '@/components/dashboard/shared'
import { DueBadge } from '@/components/productivity/todo/task-row'
import { dayLabel, splitDay } from '@/components/productivity/todo/task-views'
import { isUnsaved, useOpenTasks } from '@/components/productivity/todo/use-tasks'
import { useToday } from '@/lib/hooks/use-today'
import { useFocus } from './focus-provider'
import { TimerCard } from './timer-card'
import { useFocusOverview } from './use-focus-overview'
import { WeekBars } from './week-bars'

const toMinutes = (seconds: number) => Math.round(seconds / 60)

function Panel({
  title,
  action,
  children
}: {
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="min-w-0 rounded-2xl border bg-card p-5 shadow-card">
      <div className="mb-4 flex min-h-6 items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function TodayPlan() {
  const today = useToday()
  const { timer, start } = useFocus()
  const { data: open = [], isPending } = useOpenTasks()
  const planned = today ? splitDay(open, today).planned : []

  return (
    <Panel
      title="Today's plan"
      action={
        <Button variant="ghost" size="xs" asChild>
          <Link href="/productivity/todo">Open Tasks</Link>
        </Button>
      }
    >
      {isPending || !today ? (
        <Skeleton className="h-24 rounded-lg" />
      ) : planned.length === 0 ? (
        <EmptyState compact icon={Sun} title="Nothing planned for today" />
      ) : (
        <ul className="-mx-2 max-h-72 overflow-y-auto">
          {planned.map((task) => (
            <li
              key={task.id}
              className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-muted"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">{task.title}</span>
                <DueBadge task={task} today={today} />
              </span>
              <Button
                variant="outline"
                size="icon-sm"
                disabled={timer?.phase === 'work' || isUnsaved(task)}
                onClick={() => start('work', { type: 'task', id: task.id, title: task.title })}
                aria-label={`Focus on ${task.title}`}
                title="Focus on this"
              >
                <Play />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

export function FocusView() {
  const today = useToday()
  const { settings } = useFocus()
  const { data, isError, refetch } = useFocusOverview()

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(20rem,26rem)_minmax(0,1fr)]">
      <TimerCard />
      <div className="grid min-w-0 gap-5 xl:grid-cols-2">
        <TodayPlan />
        {isError && !data ? (
          <ErrorState
            title="Couldn't load your focus history"
            onRetry={() => refetch()}
            className="rounded-2xl border"
          />
        ) : !data || !today ? (
          [0, 1, 2].map((i) => <Skeleton key={i} className="h-60 rounded-2xl" />)
        ) : (
          <>
            <Panel title="This week">
              <div className="mb-4 space-y-2">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-2xl font-semibold tabular-nums">
                    {formatMinutes(toMinutes(data.todaySeconds))}
                    <span className="ml-2 text-xs font-normal text-muted-foreground">today</span>
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    Goal {formatMinutes(settings.dailyGoal)}
                  </span>
                </div>
                <Meter
                  value={toMinutes(data.todaySeconds)}
                  max={settings.dailyGoal}
                  color="var(--viz-2)"
                  label="Daily focus goal"
                />
                <p className="text-xs text-muted-foreground tabular-nums">
                  {data.completedToday} full session{data.completedToday === 1 ? '' : 's'} today
                </p>
              </div>
              <WeekBars
                days={data.week.map((d) => ({ date: d.date, minutes: toMinutes(d.seconds) }))}
                today={today}
              />
            </Panel>

            <Panel title="Where the time went">
              {data.byTarget.length === 0 ? (
                <EmptyState
                  compact
                  icon={Target}
                  title="Pick a task before you start"
                  description="Time per task for the last 7 days shows here."
                />
              ) : (
                <ul className="space-y-3">
                  {data.byTarget.map((entry) => (
                    <li key={entry.id} className="space-y-1.5">
                      <div className="flex justify-between gap-3 text-sm">
                        <span className="truncate">{entry.title}</span>
                        <span className="shrink-0 text-muted-foreground tabular-nums">
                          {formatMinutes(toMinutes(entry.seconds))}
                        </span>
                      </div>
                      <Meter
                        value={entry.seconds}
                        max={data.byTarget[0]?.seconds ?? 1}
                        color="var(--viz-2)"
                        className="h-1.5"
                        label={`Time on ${entry.title}`}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel title="Recent sessions">
              {data.sessions.length === 0 ? (
                <EmptyState compact icon={History} title="No sessions in the last 7 days" />
              ) : (
                <ul className="-mr-2 max-h-72 divide-y overflow-y-auto pr-2">
                  {data.sessions.map((s) => {
                    const started = new Date(s.startedAt)
                    return (
                      <li key={s.id} className="flex items-center justify-between gap-3 py-2">
                        <span className="min-w-0">
                          <span className="block truncate text-sm">{s.title ?? 'Focus'}</span>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {dayLabel(toDayKey(started), today)},{' '}
                            {started.toLocaleTimeString(undefined, {
                              hour: 'numeric',
                              minute: '2-digit'
                            })}
                            {!s.completed && ' · stopped early'}
                          </span>
                        </span>
                        <span className="shrink-0 text-sm font-medium tabular-nums">
                          {formatMinutes(toMinutes(s.durationSeconds))}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Panel>
          </>
        )}
      </div>
    </div>
  )
}
