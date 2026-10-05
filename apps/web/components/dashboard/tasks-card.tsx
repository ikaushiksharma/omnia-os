'use client'

import type { DashboardData } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Skeleton } from '@repo/ui/components/skeleton'
import { cn } from '@repo/ui/lib/utils'
import { AlertTriangle, ArrowRight, CalendarDays, ListChecks } from 'lucide-react'
import Link from 'next/link'
import { CardError, CardHead, DashCard, Meter, PRIORITY_RAMP, STATUS_COLOR } from './shared'

const PRIORITY_ORDER = ['urgent', 'high', 'medium', 'low'] as const

const QUADRANTS = [
  { key: 'do', label: 'Do now', hint: 'Urgent + important' },
  { key: 'schedule', label: 'Schedule', hint: 'Important, not urgent' },
  { key: 'delegate', label: 'Delegate', hint: 'Urgent, not important' },
  { key: 'eliminate', label: 'Drop', hint: 'Neither' }
] as const

export function TasksCard({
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
  const tasks = data?.tasks
  const breakdown = tasks?.priorityBreakdown ?? []
  const byPriority = new Map(breakdown.map((entry) => [entry.priority, entry.count]))
  const maxCount = Math.max(...breakdown.map((entry) => entry.count), 1)
  const quadrantMax = Math.max(...QUADRANTS.map((q) => tasks?.eisenhower[q.key] ?? 0), 1)

  return (
    <DashCard className="min-h-[300px]">
      <CardHead
        title="Task load"
        description={
          tasks
            ? `${tasks.open} open · ${tasks.completedToday} completed today`
            : error
              ? 'Tasks unavailable'
              : 'Loading tasks…'
        }
        icon={ListChecks}
        action={
          <Button variant="ghost" size="xs" asChild>
            <Link href="/productivity/todo">
              Open <ArrowRight aria-hidden />
            </Link>
          </Button>
        }
      />

      {error ? (
        <CardError onRetry={onRetry} />
      ) : loading || !tasks ? (
        <div className="space-y-3 px-5 pb-5">
          {['a', 'b', 'c', 'd'].map((key) => (
            <Skeleton key={key} className="h-6 w-full rounded-lg" />
          ))}
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-5 px-5 pb-5">
          {/* Overall completion: one ratio against a limit, so a meter, not a pie. */}
          <div>
            <div className="mb-1.5 flex items-baseline justify-between">
              <span className="text-muted-foreground text-xs">All-time completion</span>
              <span className="font-semibold text-sm tabular-nums">{tasks.completionRate}%</span>
            </div>
            <Meter
              value={tasks.completed}
              max={tasks.total}
              color="var(--viz-ord-3)"
              label="Task completion"
            />
            <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
              {tasks.completed} of {tasks.total} tasks closed
            </p>
          </div>

          {/* Open tasks by priority: magnitude on an ordered scale, one hue stepped. */}
          <div>
            <span className="mb-2 block text-muted-foreground text-xs">Open by priority</span>
            <ul className="space-y-1.5">
              {PRIORITY_ORDER.map((priority) => {
                const count = byPriority.get(priority) ?? 0
                const ramp = PRIORITY_RAMP[priority]
                return (
                  <li key={priority} className="flex items-center gap-2.5">
                    <span className="w-14 shrink-0 text-xs text-muted-foreground">
                      {ramp?.label}
                    </span>
                    <div className="flex h-4 flex-1 items-center">
                      <div
                        className="h-4 rounded-r-[4px] transition-[width] duration-500 ease-out"
                        style={{
                          width: `${Math.max((count / maxCount) * 100, count > 0 ? 4 : 0)}%`,
                          backgroundColor: ramp?.color
                        }}
                      />
                      <span className="ml-2 font-medium text-xs tabular-nums">{count}</span>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>

          {/* Eisenhower snapshot */}
          <div>
            <span className="mb-2 block text-muted-foreground text-xs">Eisenhower split</span>
            <div className="grid grid-cols-2 gap-1.5">
              {QUADRANTS.map((quadrant) => {
                const count = tasks.eisenhower[quadrant.key]
                return (
                  <Link
                    key={quadrant.key}
                    href="/productivity/todo"
                    title={quadrant.hint}
                    className="group rounded-lg border bg-surface-sunken px-3 py-2 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="block text-xs text-muted-foreground">{quadrant.label}</span>
                    <span className="font-semibold text-lg leading-tight tabular-nums">
                      {count}
                    </span>
                    <Meter
                      value={count}
                      max={quadrantMax}
                      className="mt-1 h-1"
                      color="var(--viz-ord-2)"
                      label={quadrant.label}
                    />
                  </Link>
                )
              })}
            </div>
          </div>

          {/* Status callouts: colour never alone, always icon + words. */}
          <div className="mt-auto flex flex-wrap gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs'
              )}
              style={{ color: tasks.overdue > 0 ? STATUS_COLOR.critical : undefined }}
            >
              <AlertTriangle className="size-3" aria-hidden />
              {tasks.overdue} overdue
            </span>
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs"
              style={{ color: tasks.dueToday > 0 ? STATUS_COLOR.warning : undefined }}
            >
              <CalendarDays className="size-3" aria-hidden />
              {tasks.dueToday} due today
            </span>
          </div>
        </div>
      )}
    </DashCard>
  )
}
