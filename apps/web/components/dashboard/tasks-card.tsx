'use client'

import { Button } from '@repo/ui/components/button'
import { Skeleton } from '@repo/ui/components/skeleton'
import { ArrowRight, ListChecks } from 'lucide-react'
import Link from 'next/link'
import { PRIORITIES, priorityMeta } from '@/components/productivity/todo/priority'
import { useOpenTasks } from '@/components/productivity/todo/use-tasks'
import { CardError, CardHead, DashCard, Meter } from './shared'

const QUADRANTS = [
  { label: 'Do first', isUrgent: true, isImportant: true },
  { label: 'Schedule', isUrgent: false, isImportant: true },
  { label: 'Delegate', isUrgent: true, isImportant: false },
  { label: 'Eliminate', isUrgent: false, isImportant: false }
]

/** How the open work is spread: by priority, and over the matrix. */
export function TasksCard() {
  const { data: tasks, isError, refetch } = useOpenTasks()

  return (
    <DashCard>
      <CardHead
        title="Task load"
        description={tasks ? `${tasks.length} open` : undefined}
        icon={ListChecks}
        action={
          <Button variant="ghost" size="xs" asChild>
            <Link href="/productivity/todo?view=all">
              All <ArrowRight aria-hidden />
            </Link>
          </Button>
        }
      />
      {tasks ? (
        <div className="space-y-5 px-5 pb-5">
          <ul className="space-y-2">
            {PRIORITIES.map((priority) => {
              const { label, color } = priorityMeta(priority)
              const count = tasks.filter((t) => t.priority === priority).length
              return (
                <li key={priority} className="flex items-center gap-3 text-xs">
                  <span className="w-14 shrink-0 text-muted-foreground">{label}</span>
                  <Meter value={count} max={tasks.length} color={color} label={`${label} tasks`} />
                  <span className="w-6 shrink-0 text-right font-medium tabular-nums">{count}</span>
                </li>
              )
            })}
          </ul>
          <div className="grid grid-cols-2 gap-2">
            {QUADRANTS.map(({ label, isUrgent, isImportant }) => (
              <Link
                key={label}
                href="/productivity/todo?view=matrix"
                className="flex items-baseline justify-between gap-2 rounded-lg bg-surface-sunken px-3 py-2 transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="text-xs text-muted-foreground">{label}</span>
                <span className="text-sm font-semibold tabular-nums">
                  {
                    tasks.filter((t) => t.isUrgent === isUrgent && t.isImportant === isImportant)
                      .length
                  }
                </span>
              </Link>
            ))}
          </div>
        </div>
      ) : isError ? (
        <CardError onRetry={() => refetch()} />
      ) : (
        <div className="px-5 pb-5">
          <Skeleton className="h-40 rounded-lg" />
        </div>
      )}
    </DashCard>
  )
}
