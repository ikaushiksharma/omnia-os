'use client'

import type { DailyBriefing, DashboardData } from '@repo/api-client'
import { tasksApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import { Skeleton } from '@repo/ui/components/skeleton'
import { cn } from '@repo/ui/lib/utils'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  CalendarDays,
  Flame,
  Mail,
  NotebookPen,
  Plus,
  Repeat2,
  RotateCw,
  Sparkles,
  Timer
} from 'lucide-react'
import Link from 'next/link'
import { type FormEvent, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useToday } from '@/lib/hooks/use-today'
import { STATUS_COLOR } from './shared'

function getGreeting(hour: number) {
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

/**
 * Greeting and date in the browser's own time zone. `null` during server rendering and
 * hydration, since the server's clock and zone are not the user's.
 */
export function useGreeting() {
  const today = useToday()
  if (!today) return null
  const now = new Date()
  return {
    greeting: getGreeting(now.getHours()),
    dateLabel: now.toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric'
    })
  }
}

// ── Quick capture ─────────────────────────────────────────────────────────────

function QuickCapture() {
  const [title, setTitle] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()

  const create = useMutation({
    mutationFn: (value: string) => tasksApi.createQuickTask({ title: value }),
    onSuccess: () => {
      setTitle('')
      inputRef.current?.focus()
      toast.success('Task added to your inbox')
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['inbox-tasks'] })
      queryClient.invalidateQueries({ queryKey: ['my-day'] })
    },
    onError: () => toast.error('Could not add that task')
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const value = title.trim()
    if (value && !create.isPending) create.mutate(value)
  }

  return (
    <form onSubmit={submit} className="flex w-full items-center gap-2">
      <div className="relative flex-1">
        <Plus
          aria-hidden
          className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-4 text-muted-foreground"
        />
        <Input
          ref={inputRef}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Capture a task…"
          aria-label="Capture a task"
          className="h-9 pl-9"
        />
      </div>
      <Button type="submit" disabled={!title.trim() || create.isPending}>
        {create.isPending ? 'Adding…' : 'Add'}
      </Button>
    </form>
  )
}

// ── Quick links ───────────────────────────────────────────────────────────────

const QUICK_LINKS = [
  { href: '/productivity/focus', label: 'Focus', icon: Timer },
  { href: '/productivity/notes', label: 'Note', icon: NotebookPen },
  { href: '/productivity/calendar', label: 'Calendar', icon: CalendarDays },
  { href: '/lifestyle/habit-tracker', label: 'Habits', icon: Repeat2 }
]

function QuickLinks() {
  return (
    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
      {QUICK_LINKS.map(({ href, label, icon: Icon }) => (
        <Button key={href} asChild variant="outline" size="sm">
          <Link href={href}>
            <Icon aria-hidden />
            {label}
          </Link>
        </Button>
      ))}
    </div>
  )
}

// ── Attention chips ───────────────────────────────────────────────────────────

function AttentionChips({ data }: { data?: DashboardData }) {
  if (!data) return null

  const chips = [
    {
      key: 'overdue',
      show: data.tasks.overdue > 0,
      icon: AlertTriangle,
      color: STATUS_COLOR.critical,
      label: `${data.tasks.overdue} overdue`,
      href: '/productivity/todo'
    },
    {
      key: 'due-today',
      show: data.tasks.dueToday > 0,
      icon: CalendarDays,
      color: STATUS_COLOR.warning,
      label: `${data.tasks.dueToday} due today`,
      href: '/productivity/todo'
    },
    {
      key: 'habits',
      show: data.habits.dueToday - data.habits.completedToday > 0,
      icon: Repeat2,
      color: STATUS_COLOR.serious,
      label: `${data.habits.dueToday - data.habits.completedToday} habits pending`,
      href: '/lifestyle/habit-tracker'
    },
    {
      key: 'emails',
      show: data.emails.unread > 0,
      icon: Mail,
      color: STATUS_COLOR.serious,
      label: `${data.emails.unread} unread`,
      href: '/communications/emails'
    }
  ].filter((chip) => chip.show)

  if (chips.length === 0) {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs"
        style={{ color: STATUS_COLOR.good }}
      >
        <Sparkles className="size-3.5" aria-hidden />
        Nothing needs you right now
      </span>
    )
  }

  return (
    <div className="flex flex-wrap gap-2">
      {chips.map(({ key, icon: Icon, color, label, href }) => (
        <Link
          key={key}
          href={href}
          className="inline-flex items-center gap-1.5 rounded-full border bg-card px-2.5 py-1 text-xs text-foreground tabular-nums transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Icon className="size-3.5" style={{ color }} aria-hidden />
          {label}
        </Link>
      ))}
    </div>
  )
}

// ── Hero ──────────────────────────────────────────────────────────────────────

export function DashboardHero({
  data,
  briefing,
  briefingLoading,
  briefingError,
  onRetryBriefing,
  loading,
  error,
  onRetry
}: {
  data?: DashboardData
  briefing?: DailyBriefing
  briefingLoading: boolean
  briefingError: boolean
  onRetryBriefing: () => void
  loading: boolean
  error: boolean
  onRetry: () => void
}) {
  const streak = data?.streak.current ?? 0

  return (
    <section
      aria-label="Today at a glance"
      className="overflow-hidden rounded-2xl border bg-card shadow-xs"
    >
      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[1.35fr_1fr]">
        {/* Left: streak + what needs attention */}
        {error ? (
          <div className="flex flex-wrap items-center gap-3" role="alert">
            <AlertTriangle className="size-4 text-destructive" aria-hidden />
            <p className="text-sm text-muted-foreground">Couldn't load your dashboard.</p>
            <Button variant="outline" size="sm" onClick={onRetry}>
              <RotateCw aria-hidden />
              Try again
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <div className="flex items-center gap-3">
              <Flame
                aria-hidden
                className="size-6"
                style={{ color: streak > 0 ? STATUS_COLOR.warning : 'var(--viz-muted)' }}
              />
              <div>
                {loading ? (
                  <Skeleton className="h-9 w-16" />
                ) : (
                  <span className="block font-semibold text-4xl leading-none tabular-nums">
                    {streak}
                  </span>
                )}
                <span className="mt-1 block text-muted-foreground text-xs tabular-nums">
                  day streak{data?.streak.best ? `, best ${data.streak.best}` : ''}
                </span>
              </div>
            </div>

            <div className="hidden h-10 w-px bg-border sm:block" aria-hidden />

            <div className="flex min-w-0 flex-col gap-1.5">
              <span className="text-muted-foreground text-xs">Needs attention</span>
              {loading ? <Skeleton className="h-6 w-48" /> : <AttentionChips data={data} />}
            </div>
          </div>
        )}

        {/* Right: capture + shortcuts */}
        <div className="flex flex-col justify-between gap-3">
          <QuickCapture />
          <QuickLinks />
        </div>
      </div>

      {/* Briefing strip */}
      <div className="border-t bg-muted/30 px-5 py-4 sm:px-6">
        <div className="flex items-start gap-2.5">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <div className="min-w-0 flex-1">
            {briefingLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ) : briefingError ? (
              <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
                Couldn't load your briefing.
                <Button variant="link" size="sm" className="h-auto p-0" onClick={onRetryBriefing}>
                  Try again
                </Button>
              </p>
            ) : (
              <>
                <p className="max-w-[80ch] text-sm leading-relaxed text-foreground">
                  {briefing?.summary ?? 'Your briefing will appear here once the day gets going.'}
                </p>
                {briefing && briefing.taskHighlights.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                    {briefing.taskHighlights.slice(0, 4).map((task) => (
                      <li
                        key={task.id}
                        className="flex items-center gap-1.5 text-muted-foreground text-xs"
                      >
                        <span
                          aria-hidden
                          className={cn('size-1.5 shrink-0 rounded-full')}
                          style={{
                            backgroundColor:
                              task.priority === 'urgent'
                                ? STATUS_COLOR.critical
                                : task.priority === 'high'
                                  ? STATUS_COLOR.serious
                                  : 'var(--viz-muted)'
                          }}
                        />
                        <span className="max-w-[22ch] truncate">{task.title}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
