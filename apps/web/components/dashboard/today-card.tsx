'use client'

import type { DashboardEvent } from '@repo/api-client'
import { dueDay, toDayKey } from '@repo/core'
import { Button } from '@repo/ui/components/button'
import { Skeleton } from '@repo/ui/components/skeleton'
import { ArrowRight, CalendarCheck, Coffee } from 'lucide-react'
import Link from 'next/link'
import { QuickAddBar } from '@/components/productivity/todo/quick-add-bar'
import { TaskListProvider } from '@/components/productivity/todo/task-list-context'
import { TaskRow } from '@/components/productivity/todo/task-row'
import { splitDay } from '@/components/productivity/todo/task-views'
import { useCompletedTasks, useOpenTasks } from '@/components/productivity/todo/use-tasks'
import { useToday } from '@/lib/hooks/use-today'
import { CardError, CardHead, DashCard, EmptyState } from './shared'

/** Longer days link to My Day instead of pushing the rest of Home down. */
const SHOWN = 7

function eventTime({ allDay, startTime, endTime }: DashboardEvent) {
  if (allDay) return 'All day'
  const time = (iso: string) =>
    new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  return `${time(startTime)} to ${time(endTime)}`
}

function Events({ events }: { events: DashboardEvent[] }) {
  return (
    <ul className="space-y-1.5">
      {events.map((event) => (
        <li key={event.id} className="flex gap-3 rounded-lg bg-surface-sunken px-3 py-2">
          <span className="w-0.5 shrink-0 rounded-full bg-primary" aria-hidden />
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">{event.title}</span>
            <span className="text-xs text-muted-foreground tabular-nums">{eventTime(event)}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

/** Today's events, then planned, due and overdue tasks: the same tasks My Day has. */
export function TodayCard({ events }: { events: DashboardEvent[] }) {
  const today = useToday()
  const { data: open = [], isPending, isError, refetch } = useOpenTasks()
  const { data: completed = [] } = useCompletedTasks()

  const { planned, leftOver, toPlan } = splitDay(open, today ?? '')
  const dueToday = toPlan.filter((t) => t.dueDate && dueDay(t.dueDate) === today)
  const tasks = [...planned, ...dueToday, ...leftOver]
  const done = completed.filter(
    (t) => t.completedAt && toDayKey(new Date(t.completedAt)) === today
  ).length

  return (
    <DashCard>
      <CardHead
        title="Today"
        description={`${tasks.length} to do · ${done} done`}
        icon={CalendarCheck}
        action={
          <Button variant="ghost" size="xs" asChild>
            <Link href="/productivity/todo">
              My Day <ArrowRight aria-hidden />
            </Link>
          </Button>
        }
      />
      <div className="space-y-4 px-5 pb-5">
        <QuickAddBar planToday />
        {events.length > 0 && <Events events={events} />}
        {isPending || !today ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-14 rounded-lg" />
            ))}
          </div>
        ) : isError && open.length === 0 ? (
          <CardError onRetry={() => refetch()} />
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={Coffee}
            message={done > 0 ? 'All done for today.' : 'Nothing planned for today.'}
          />
        ) : (
          <TaskListProvider>
            <ul className="space-y-1.5">
              {tasks.slice(0, SHOWN).map((task) => (
                <li key={task.id}>
                  <TaskRow task={task} today={today} />
                </li>
              ))}
            </ul>
          </TaskListProvider>
        )}
        {tasks.length > SHOWN && (
          <Button variant="ghost" size="sm" className="w-full" asChild>
            <Link href="/productivity/todo">See {tasks.length - SHOWN} more</Link>
          </Button>
        )}
      </div>
    </DashCard>
  )
}
