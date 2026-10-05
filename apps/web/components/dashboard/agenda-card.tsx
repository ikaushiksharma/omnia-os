'use client'

import type { AgendaEntry } from '@repo/api-client'
import { tasksApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Skeleton } from '@repo/ui/components/skeleton'
import { cn } from '@repo/ui/lib/utils'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, CalendarClock, Check, CircleDot, Coffee } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { toast } from 'sonner'
import { CardError, CardHead, DashCard, EmptyState, PRIORITY_RAMP } from './shared'

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

function AgendaRow({ entry, isNext }: { entry: AgendaEntry; isNext: boolean }) {
  const queryClient = useQueryClient()
  const [done, setDone] = useState(false)

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    queryClient.invalidateQueries({ queryKey: ['my-day'] })
    queryClient.invalidateQueries({ queryKey: ['inbox-tasks'] })
  }

  // Plain call rather than the mutation: the row may already have left the agenda.
  const undo = () => {
    if (!entry.projectId) return
    setDone(false)
    tasksApi.updateTask(entry.projectId, entry.id, { completedAt: null }).then(refresh, () => {
      setDone(true)
      toast.error('Could not reopen that task')
    })
  }

  const setCompleted = useMutation({
    mutationFn: (completed: boolean) => {
      if (!entry.projectId) throw new Error('Not a task')
      return tasksApi.updateTask(entry.projectId, entry.id, {
        completedAt: completed ? new Date().toISOString() : null
      })
    },
    // Optimistic: the row strikes through at once and rolls back on failure.
    onMutate: (completed) => setDone(completed),
    onSuccess: (_result, completed) => {
      refresh()
      if (!completed) return
      toast.success('Task completed', {
        action: { label: 'Undo', onClick: undo }
      })
    },
    onError: (_error, completed) => {
      setDone(!completed)
      toast.error(completed ? 'Could not complete that task' : 'Could not reopen that task')
    }
  })

  const isTask = entry.kind === 'task'
  const accent = isTask
    ? (PRIORITY_RAMP[entry.priority ?? 'medium']?.color ?? 'var(--viz-ord-2)')
    : (entry.color ?? 'var(--viz-2)')

  return (
    <li
      className={cn(
        'group relative flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors',
        'hover:bg-muted',
        done && 'opacity-60'
      )}
    >
      <div className="w-14 shrink-0 pt-0.5 text-right">
        <span className="text-xs text-muted-foreground tabular-nums">
          {entry.allDay ? 'All day' : formatTime(entry.startTime)}
        </span>
      </div>

      <span
        className="mt-1.5 size-2 shrink-0 rounded-full ring-2 ring-card"
        style={{ backgroundColor: accent }}
        aria-hidden
      />

      <div className="min-w-0 flex-1">
        <p className={cn('truncate font-medium text-sm', done && 'line-through')}>{entry.title}</p>
        <p className="truncate text-xs text-muted-foreground">
          {isTask
            ? `Task${entry.projectName ? ` · ${entry.projectName}` : ''}${
                entry.priority ? ` · ${PRIORITY_RAMP[entry.priority]?.label ?? entry.priority}` : ''
              }`
            : `Event${entry.endTime && !entry.allDay ? ` · until ${formatTime(entry.endTime)}` : ''}`}
        </p>
      </div>

      {isNext && !done && (
        <span className="mt-0.5 hidden shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary sm:inline-flex">
          <CircleDot className="size-3" aria-hidden /> Next
        </span>
      )}

      {isTask && !done && (
        <button
          type="button"
          onClick={() => setCompleted.mutate(true)}
          disabled={setCompleted.isPending}
          aria-label={`Complete ${entry.title}`}
          className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border text-muted-foreground opacity-0 transition-[opacity,background-color,color,border-color] hover:border-transparent hover:bg-[var(--viz-good)] hover:text-white focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100"
        >
          <Check className="size-3.5" aria-hidden />
        </button>
      )}
    </li>
  )
}

export function AgendaCard({
  agenda,
  loading,
  error,
  onRetry
}: {
  agenda: AgendaEntry[]
  loading: boolean
  error: boolean
  onRetry: () => void
}) {
  const now = Date.now()
  const nextIndex = agenda.findIndex(
    (entry) => !entry.allDay && new Date(entry.startTime).getTime() >= now
  )

  return (
    <DashCard className="min-h-[360px]">
      <CardHead
        title="Today"
        description={
          loading
            ? 'Loading your schedule…'
            : error
              ? 'Schedule unavailable'
              : `${agenda.length} item${agenda.length === 1 ? '' : 's'} on the plate`
        }
        icon={CalendarClock}
        action={
          <Button variant="ghost" size="xs" asChild>
            <Link href="/productivity/calendar">
              Calendar <ArrowRight aria-hidden />
            </Link>
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-2 px-5 pb-5">
          {['a', 'b', 'c', 'd'].map((key) => (
            <Skeleton key={key} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      ) : error ? (
        <CardError onRetry={onRetry} />
      ) : agenda.length === 0 ? (
        <EmptyState
          icon={Coffee}
          message="Nothing scheduled today. A rare and beautiful thing."
          action={
            <Button variant="outline" size="sm" asChild>
              <Link href="/productivity/todo">Plan your day</Link>
            </Button>
          }
        />
      ) : (
        <ul className="relative flex-1 space-y-0.5 px-2 pb-4">
          {/* Rail behind the dots, offset to their centre:
              ul px-2 + li px-3 + time column w-14 + gap-3 + half the 8px dot. */}
          <span
            aria-hidden
            className="absolute top-3 bottom-3 left-[calc(0.5rem+0.75rem+3.5rem+0.75rem+0.25rem)] w-px bg-border"
          />
          {agenda.map((entry, index) => (
            <AgendaRow
              key={`${entry.kind}-${entry.id}`}
              entry={entry}
              isNext={index === nextIndex}
            />
          ))}
        </ul>
      )}
    </DashCard>
  )
}
