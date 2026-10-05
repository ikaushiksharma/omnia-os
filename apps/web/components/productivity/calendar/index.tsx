'use client'

import type { CalendarEvent, CalendarTask } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Label } from '@repo/ui/components/label'
import { PageHeader, pageGutter } from '@repo/ui/components/page-header'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@repo/ui/components/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from '@repo/ui/components/sheet'
import { Skeleton } from '@repo/ui/components/skeleton'
import { EmptyState, ErrorState } from '@repo/ui/components/state'
import { cn } from '@repo/ui/lib/utils'
import { AlertCircle, CalendarDays, ChevronLeft, ChevronRight, FolderOpen } from 'lucide-react'
import Link from 'next/link'
import type * as React from 'react'
import { useEffect, useMemo, useState } from 'react'
import { PriorityBadge } from '@/components/productivity/todo/priority'
import { TaskEditSheet } from '@/components/productivity/todo/task-edit-sheet'

// ── Helpers ───────────────────────────────────────────────────────────────────

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
]
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
/** Items listed in a day cell before collapsing into "+N more". */
const CELL_LIMIT = 3
const EVENT_COLOR = 'var(--primary)'

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? '' : 's'}`
}

function formatEventTime(e: CalendarEvent) {
  if (e.allDay) return 'All day'
  const opts: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' }
  return `${new Date(e.startTime).toLocaleTimeString([], opts)} - ${new Date(e.endTime).toLocaleTimeString([], opts)}`
}

function useMinWidth(px: number) {
  const [matches, setMatches] = useState(false)
  useEffect(() => {
    const mql = window.matchMedia(`(min-width: ${px}px)`)
    const onChange = () => setMatches(mql.matches)
    onChange()
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [px])
  return matches
}

// ── Day detail (side panel on wide screens, sheet on small ones) ─────────────

function DayDetail({
  tasks,
  events,
  onOpenTask
}: {
  tasks: CalendarTask[]
  events: CalendarEvent[]
  onOpenTask: (task: CalendarTask) => void
}) {
  if (tasks.length === 0 && events.length === 0) {
    return <EmptyState compact icon={CalendarDays} title="Nothing on this day" />
  }

  return (
    <div className="space-y-4">
      {events.length > 0 && (
        <section aria-label="Events" className="space-y-1.5">
          <h3 className="text-xs font-medium text-muted-foreground">Events</h3>
          <ul className="space-y-1.5">
            {events.map((e) => (
              <li key={e.id} className="flex gap-2.5 rounded-lg border bg-card px-3 py-2">
                <span
                  className="mt-1.5 size-2 shrink-0 rounded-full"
                  style={{ background: EVENT_COLOR }}
                  aria-hidden
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium leading-snug">{e.title}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">{formatEventTime(e)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tasks.length > 0 && (
        <section aria-label="Tasks due" className="space-y-1.5">
          <h3 className="text-xs font-medium text-muted-foreground">Tasks due</h3>
          <ul className="space-y-1.5">
            {tasks.map((task) => (
              <li key={task.id} className="flex items-start gap-1 rounded-lg border bg-card">
                <button
                  type="button"
                  onClick={() => onOpenTask(task)}
                  aria-label={`Edit ${task.title}`}
                  className="min-w-0 flex-1 space-y-1 rounded-lg px-3 py-2 text-left transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <p className="text-sm font-medium leading-snug">{task.title}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                    <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                      <span
                        className="size-1.5 shrink-0 rounded-full"
                        style={{ background: task.project.color }}
                        aria-hidden
                      />
                      <span className="truncate">
                        {task.project.name} · {task.column.name}
                      </span>
                    </span>
                    <PriorityBadge priority={task.priority} />
                  </div>
                </button>
                <Button
                  asChild
                  variant="ghost"
                  size="icon-sm"
                  className="m-1 shrink-0 text-muted-foreground"
                >
                  <Link
                    href={`/productivity/projects/${task.project.id}`}
                    aria-label={`Open project ${task.project.name}`}
                    title="Open project"
                  >
                    <FolderOpen />
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────

/**
 * Month calendar. Receives tasks that are already filtered (non-completed, have dueDate)
 * by the API, plus synced Google events.
 */
export function ProductivityCalendar({
  tasks,
  googleEvents = [],
  loading = false,
  onRetryTasks,
  tasksError = false,
  eventsError = false,
  onRetryEvents,
  headerActions
}: {
  tasks: CalendarTask[]
  googleEvents?: CalendarEvent[]
  loading?: boolean
  tasksError?: boolean
  onRetryTasks?: () => void
  eventsError?: boolean
  onRetryEvents?: () => void
  headerActions?: React.ReactNode
}) {
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())
  const [selected, setSelected] = useState<Date | null>(null)
  const [filterProjectId, setFilterProjectId] = useState<string>('all')
  const [editTask, setEditTask] = useState<CalendarTask | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const isWide = useMinWidth(1024)

  const projects = useMemo(() => {
    const map = new Map<string, { id: string; name: string; color: string }>()
    for (const t of tasks) {
      if (!map.has(t.project.id)) map.set(t.project.id, t.project)
    }
    return Array.from(map.values())
  }, [tasks])

  const filteredTasks = useMemo(() => {
    const withDue = tasks.filter((t) => t.dueDate)
    if (filterProjectId === 'all') return withDue
    return withDue.filter((t) => t.project.id === filterProjectId)
  }, [tasks, filterProjectId])

  function tasksOn(date: Date) {
    return filteredTasks.filter((t) => t.dueDate && isSameDay(new Date(t.dueDate), date))
  }

  function eventsOn(date: Date) {
    return googleEvents
      .filter((e) => isSameDay(new Date(e.startTime), date))
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
  }

  function prevMonth() {
    if (month === 0) {
      setYear((y) => y - 1)
      setMonth(11)
    } else setMonth((m) => m - 1)
  }

  function nextMonth() {
    if (month === 11) {
      setYear((y) => y + 1)
      setMonth(0)
    } else setMonth((m) => m + 1)
  }

  function openTask(task: CalendarTask) {
    setEditTask(task)
    setEditOpen(true)
  }

  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstDay = new Date(year, month, 1).getDay()
  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7

  const selectedTasks = selected ? tasksOn(selected) : []
  const selectedEvents = selected ? eventsOn(selected) : []
  const selectedLabel = selected?.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  })
  const selectedSummary = `${plural(selectedTasks.length, 'task')} due, ${plural(selectedEvents.length, 'event')}`

  const overdueCount = filteredTasks.filter(
    (t) => t.dueDate && new Date(t.dueDate) < today && !isSameDay(new Date(t.dueDate), today)
  ).length

  const detail = <DayDetail tasks={selectedTasks} events={selectedEvents} onOpenTask={openTask} />

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader
        title="Calendar"
        description={
          overdueCount > 0 ? (
            <span className="inline-flex items-center gap-1.5">
              <AlertCircle className="size-3.5 text-destructive" aria-hidden />
              {plural(overdueCount, 'task')} overdue
            </span>
          ) : (
            'Tasks by due date, with your synced Google events.'
          )
        }
        actions={
          <>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={prevMonth}
                aria-label="Previous month"
              >
                <ChevronLeft />
              </Button>
              <h2
                className="w-36 text-center text-sm font-semibold tabular-nums"
                aria-live="polite"
              >
                {MONTH_NAMES[month]} {year}
              </h2>
              <Button variant="ghost" size="icon-sm" onClick={nextMonth} aria-label="Next month">
                <ChevronRight />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setYear(today.getFullYear())
                  setMonth(today.getMonth())
                }}
              >
                Today
              </Button>
            </div>
            <Label htmlFor="calendar-project" className="sr-only">
              Project
            </Label>
            <Select value={filterProjectId} onValueChange={setFilterProjectId}>
              <SelectTrigger id="calendar-project" size="sm" className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="all">All projects</SelectItem>
                {projects.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {headerActions}
          </>
        }
      />

      {eventsError && (
        <div className={cn('pb-3', pageGutter)}>
          <div
            role="alert"
            className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border bg-card px-3 py-2 text-sm"
          >
            <AlertCircle className="size-4 shrink-0 text-destructive" aria-hidden />
            <span className="flex-1">Couldn't load Google Calendar events.</span>
            {onRetryEvents && (
              <Button variant="outline" size="xs" onClick={onRetryEvents}>
                Try again
              </Button>
            )}
          </div>
        </div>
      )}

      <div className={cn('flex flex-1 gap-6 pb-8', pageGutter)}>
        <div className="min-w-0 flex-1">
          {tasksError ? (
            <ErrorState
              title="Couldn't load your calendar"
              onRetry={onRetryTasks}
              className="rounded-xl border"
            />
          ) : (
            <>
              <div className="mb-1 grid grid-cols-7 gap-1" aria-hidden>
                {DAY_NAMES.map((d) => (
                  <div
                    key={d}
                    className="py-1 text-center text-xs font-medium text-muted-foreground"
                  >
                    <span className="sm:hidden">{d.charAt(0)}</span>
                    <span className="hidden sm:inline">{d}</span>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: totalCells }).map((_cell, i) => {
                  const dayNum = i - firstDay + 1
                  const isValid = dayNum >= 1 && dayNum <= daysInMonth
                  if (!isValid || loading) {
                    return loading && isValid ? (
                      <Skeleton
                        key={`day-${year}-${month}-${dayNum}`}
                        className="min-h-12 rounded-lg md:min-h-24"
                      />
                    ) : (
                      <div
                        // biome-ignore lint/suspicious/noArrayIndexKey: padding cells have no identity
                        key={`blank-${i}`}
                        aria-hidden
                      />
                    )
                  }

                  const date = new Date(year, month, dayNum)
                  const isToday = isSameDay(date, today)
                  const isSelected = selected ? isSameDay(date, selected) : false
                  const dayTasks = tasksOn(date)
                  const dayEvents = eventsOn(date)
                  const isPast = date < today && !isToday
                  const items = [
                    ...dayTasks.map((t) => ({
                      id: `t-${t.id}`,
                      title: t.title,
                      color: t.project.color
                    })),
                    ...dayEvents.map((e) => ({
                      id: `e-${e.id}`,
                      title: e.title,
                      color: EVENT_COLOR
                    }))
                  ]
                  const hidden = items.length - CELL_LIMIT

                  return (
                    <button
                      key={`day-${year}-${month}-${dayNum}`}
                      type="button"
                      onClick={() => setSelected(isSelected ? null : date)}
                      aria-pressed={isSelected}
                      aria-label={`${date.toLocaleDateString(undefined, {
                        weekday: 'long',
                        month: 'long',
                        day: 'numeric'
                      })}, ${plural(dayTasks.length, 'task')}, ${plural(dayEvents.length, 'event')}`}
                      className={cn(
                        'flex min-h-12 min-w-0 flex-col items-center gap-1 rounded-lg border bg-card p-1 text-left transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none md:min-h-24 md:items-stretch md:p-1.5',
                        isSelected && 'border-primary ring-1 ring-primary',
                        !isSelected && isPast && dayTasks.length > 0 && 'border-destructive/50',
                        isPast && 'bg-surface-sunken'
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-6 items-center justify-center rounded-full text-xs font-medium tabular-nums',
                          isToday && 'bg-primary text-primary-foreground',
                          !isToday && 'text-muted-foreground'
                        )}
                      >
                        {dayNum}
                      </span>

                      {/* Small screens: dots only */}
                      {items.length > 0 && (
                        <span
                          className="flex flex-wrap justify-center gap-0.5 md:hidden"
                          aria-hidden
                        >
                          {items.slice(0, 4).map((item) => (
                            <span
                              key={item.id}
                              className="size-1.5 rounded-full"
                              style={{ background: item.color }}
                            />
                          ))}
                        </span>
                      )}

                      {/* Wider screens: titles */}
                      <span className="hidden w-full min-w-0 flex-col gap-0.5 md:flex" aria-hidden>
                        {items.slice(0, CELL_LIMIT).map((item) => (
                          <span
                            key={item.id}
                            className="flex min-w-0 items-center gap-1 rounded bg-muted px-1 py-px text-xs"
                          >
                            <span
                              className="size-1.5 shrink-0 rounded-full"
                              style={{ background: item.color }}
                            />
                            <span className="truncate">{item.title}</span>
                          </span>
                        ))}
                        {hidden > 0 && (
                          <span className="px-1 text-xs text-muted-foreground">+{hidden} more</span>
                        )}
                      </span>
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </div>

        <aside
          aria-label="Selected day"
          className="sticky top-4 hidden w-72 shrink-0 self-start rounded-xl border bg-card lg:block"
        >
          {selected ? (
            <>
              <div className="border-b px-4 py-3">
                <p className="text-sm font-semibold">{selectedLabel}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{selectedSummary}</p>
              </div>
              <div className="max-h-[70dvh] overflow-y-auto p-3">{detail}</div>
            </>
          ) : (
            <EmptyState
              compact
              icon={CalendarDays}
              title="Pick a day"
              description="Select a date to see its tasks and events."
            />
          )}
        </aside>
      </div>

      <Sheet
        open={selected !== null && !isWide}
        onOpenChange={(open) => {
          if (!open) setSelected(null)
        }}
      >
        <SheetContent side="bottom" className="max-h-[85dvh] gap-0 rounded-t-xl">
          <SheetHeader className="pr-12">
            <SheetTitle>{selectedLabel}</SheetTitle>
            <SheetDescription>{selectedSummary}</SheetDescription>
          </SheetHeader>
          <div className="overflow-y-auto px-4 pb-6">{detail}</div>
        </SheetContent>
      </Sheet>

      {editTask && <TaskEditSheet task={editTask} open={editOpen} onOpenChange={setEditOpen} />}
    </div>
  )
}
