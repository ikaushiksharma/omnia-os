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
  Sparkles,
  Timer
} from 'lucide-react'
import Link from 'next/link'
import { type FormEvent, useState } from 'react'
import { toast } from 'sonner'
import { STATUS_COLOR } from './shared'

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

// ── Quick capture ─────────────────────────────────────────────────────────────

function QuickCapture() {
  const [title, setTitle] = useState('')
  const queryClient = useQueryClient()

  const create = useMutation({
    mutationFn: (value: string) => tasksApi.createQuickTask({ title: value }),
    onSuccess: () => {
      setTitle('')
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
    if (value) create.mutate(value)
  }

  return (
    <form onSubmit={submit} className="flex w-full items-center gap-2">
      <div className="relative flex-1">
        <Plus className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-4 text-muted-foreground" />
        <Input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Capture a task…"
          aria-label="Capture a task"
          className="h-10 rounded-xl border border-glass-border pl-9"
          disabled={create.isPending}
        />
      </div>
      <Button type="submit" size="sm" className="h-10 rounded-xl px-4" disabled={!title.trim()}>
        Add
      </Button>
    </form>
  )
}

// ── Quick links ───────────────────────────────────────────────────────────────

const QUICK_LINKS = [
  { href: '/productivity/focus', label: 'Focus', icon: Timer },
  { href: '/productivity/notes', label: 'Note', icon: NotebookPen },
  { href: '/productivity/calendar', label: 'Calendar', icon: CalendarDays },
  { href: '/lifestyle/habit-tracker/dashboard', label: 'Habits', icon: Repeat2 }
]

function QuickLinks() {
  return (
    <div className="flex flex-wrap gap-2">
      {QUICK_LINKS.map(({ href, label, icon: Icon }) => (
        <Button
          key={href}
          asChild
          variant="outline"
          size="sm"
          className="h-9 rounded-xl border-glass-border bg-white/5 px-3"
        >
          <Link href={href}>
            <Icon className="size-3.5" />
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
      href: '/lifestyle/habit-tracker/dashboard'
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
        className="inline-flex items-center gap-1.5 rounded-full border border-glass-border px-2.5 py-1 text-xs"
        style={{ color: STATUS_COLOR.good }}
      >
        <Sparkles className="size-3.5" />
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
          className="inline-flex items-center gap-1.5 rounded-full border border-glass-border bg-white/5 px-2.5 py-1 text-xs text-foreground transition-colors hover:bg-accent/70"
        >
          <Icon className="size-3.5" style={{ color }} />
          {label}
        </Link>
      ))}
    </div>
  )
}

// ── Hero ──────────────────────────────────────────────────────────────────────

export function DashboardHero({
  firstName,
  data,
  briefing,
  briefingLoading,
  loading
}: {
  firstName: string
  data?: DashboardData
  briefing?: DailyBriefing
  briefingLoading: boolean
  loading: boolean
}) {
  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  })

  const streak = data?.streak.current ?? 0

  return (
    <section className="relative overflow-hidden rounded-3xl border border-glass-border bg-card shadow-sm backdrop-blur-xl">
      {/* Ambient wash — decorative only, never behind a data mark. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            'radial-gradient(120% 140% at 0% 0%, color-mix(in srgb, var(--primary) 22%, transparent) 0%, transparent 55%), radial-gradient(100% 120% at 100% 0%, color-mix(in srgb, var(--secondary) 18%, transparent) 0%, transparent 50%)'
        }}
      />

      <div className="relative grid gap-6 p-6 lg:grid-cols-[1.35fr_1fr] lg:p-7">
        {/* Left: identity + streak */}
        <div className="flex flex-col justify-between gap-5">
          <div>
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              {today}
            </p>
            <h1 className="mt-1 font-semibold text-2xl tracking-tight sm:text-3xl">
              {getGreeting()}, {firstName}
            </h1>
          </div>

          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <div className="flex items-end gap-2.5">
              <Flame
                className="mb-2 size-7"
                style={{ color: streak > 0 ? STATUS_COLOR.warning : 'var(--viz-muted)' }}
              />
              <div>
                {loading ? (
                  <Skeleton className="h-12 w-20" />
                ) : (
                  <span className="block font-semibold text-5xl leading-none">{streak}</span>
                )}
                <span className="mt-1 block text-muted-foreground text-xs">
                  day streak{data?.streak.best ? ` · best ${data.streak.best}` : ''}
                </span>
              </div>
            </div>

            <div className="hidden h-10 w-px bg-border sm:block" />

            <div className="flex flex-col gap-1.5">
              <span className="text-muted-foreground text-xs">Needs attention</span>
              {loading ? <Skeleton className="h-6 w-48" /> : <AttentionChips data={data} />}
            </div>
          </div>
        </div>

        {/* Right: capture + shortcuts */}
        <div className="flex flex-col justify-between gap-4">
          <QuickCapture />
          <QuickLinks />
        </div>
      </div>

      {/* Briefing strip */}
      <div className="relative border-glass-border border-t px-6 py-4 lg:px-7">
        <div className="flex items-start gap-2.5">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            {briefingLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ) : (
              <>
                <p className="text-sm leading-relaxed text-foreground/90">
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
