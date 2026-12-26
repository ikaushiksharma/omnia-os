'use client'

import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors
} from '@dnd-kit/core'
import type { CalendarEvent, TaskWithProject } from '@repo/api-client'
import { type DayKey, dayKeyToLocalDate, dueDay, isOverdue, toDayKey } from '@repo/core'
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
import { useEffect, useState } from 'react'
import { PriorityBadge } from '@/components/productivity/todo/priority'
import { TaskSheet } from '@/components/productivity/todo/task-sheet'
import { byDue, timeLabel } from '@/components/productivity/todo/task-views'
import { isUnsaved, useSaveTasks } from '@/components/productivity/todo/use-tasks'
import { useToday } from '@/lib/hooks/use-today'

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

function groupBy<T>(items: T[], keyOf: (item: T) => DayKey): Map<DayKey, T[]> {
  const groups = new Map<DayKey, T[]>()
  for (const item of items) {
    const key = keyOf(item)
    groups.set(key, [...(groups.get(key) ?? []), item])
  }
  return groups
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
  tasks: TaskWithProject[]
  events: CalendarEvent[]
  onOpenTask: (task: TaskWithProject) => void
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
                        {task.dueTime && `${timeLabel(task.dueTime)} · `}
                        {task.project.name}
                        {!task.project.isInbox && ` · ${task.column.name}`}
                      </span>
                    </span>
                    <PriorityBadge priority={task.priority} />
                  </div>
                </button>
                {!task.project.isInbox && (
                  <Button
                    asChild
                    variant="ghost"
                    size="icon-sm"
                    className="m-1 shrink-0 text-muted-foreground"
                  >
                    <Link
                      href={`/productivity/projects/${task.project.id}`}
                      prefetch
                      aria-label={`Open project ${task.project.name}`}
                      title="Open project"
                    >
                      <FolderOpen />
                    </Link>
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

// ── Day cell ──────────────────────────────────────────────────────────────────

function TaskChip({ task, onOpen }: { task: TaskWithProject; onOpen: () => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: task.id,
    disabled: isUnsaved(task)
  })
  return (
    <button
      ref={setNodeRef}
      type="button"
      {...attributes}
      {...listeners}
      onClick={onOpen}
      title={task.title}
      className={cn(
        'pointer-events-auto flex w-full min-w-0 items-center gap-1 rounded bg-muted px-1 py-px text-left text-xs outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring/50',
        isDragging && 'opacity-40'
      )}
    >
      <span
        className="size-1.5 shrink-0 rounded-full"
        style={{ background: task.project.color }}
        aria-hidden
      />
      <span className="truncate">{task.title}</span>
    </button>
  )
}

function DayCell({
  day,
  today,
  tasks,
  events,
  selected,
  onSelect,
  onOpenTask
}: {
  day: DayKey
  today: DayKey | null
  tasks: TaskWithProject[]
  events: CalendarEvent[]
  selected: boolean
  onSelect: () => void
  onOpenTask: (task: TaskWithProject) => void
}) {
  const { setNodeRef, isOver } = useDroppable({ id: day })
  const isToday = day === today
  const isPast = !!today && day < today
  const shownTasks = tasks.slice(0, CELL_LIMIT)
  const shownEvents = events.slice(0, CELL_LIMIT - shownTasks.length)
  const hidden = tasks.length + events.length - shownTasks.length - shownEvents.length
  const dots = [
    ...tasks.map((t) => ({ id: t.id, color: t.project.color })),
    ...events.map((e) => ({ id: e.id, color: EVENT_COLOR }))
  ]

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'relative min-h-12 min-w-0 rounded-lg border bg-card transition-colors md:min-h-28',
        isPast && 'bg-surface-sunken',
        !selected && isPast && tasks.length > 0 && 'border-destructive/50',
        selected && 'border-primary ring-1 ring-primary',
        isOver && 'border-primary/60 bg-primary/5'
      )}
    >
      {/* Covers the cell, so a click anywhere but a task picks the day. */}
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        aria-label={`${dayKeyToLocalDate(day).toLocaleDateString(undefined, {
          weekday: 'long',
          month: 'long',
          day: 'numeric'
        })}, ${plural(tasks.length, 'task')}, ${plural(events.length, 'event')}`}
        className="absolute inset-0 rounded-lg outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring/50"
      />
      <div className="pointer-events-none relative flex flex-col items-center gap-1 p-1 md:items-stretch md:p-1.5">
        <span
          className={cn(
            'flex size-6 items-center justify-center rounded-full text-xs font-medium tabular-nums',
            isToday ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'
          )}
          aria-hidden
        >
          {Number(day.slice(8))}
        </span>
        <span className="flex flex-wrap justify-center gap-0.5 md:hidden" aria-hidden>
          {dots.slice(0, 4).map((dot) => (
            <span
              key={dot.id}
              className="size-1.5 rounded-full"
              style={{ background: dot.color }}
            />
          ))}
        </span>
        <div className="hidden min-w-0 flex-col gap-0.5 md:flex">
          {shownTasks.map((task) => (
            <TaskChip key={task.id} task={task} onOpen={() => onOpenTask(task)} />
          ))}
          {shownEvents.map((event) => (
            <span
              key={event.id}
              className="flex min-w-0 items-center gap-1 px-1 py-px text-xs text-muted-foreground"
              aria-hidden
            >
              <span
                className="size-1.5 shrink-0 rounded-full"
                style={{ background: EVENT_COLOR }}
              />
              <span className="truncate">{event.title}</span>
            </span>
          ))}
          {hidden > 0 && <span className="px-1 text-xs text-muted-foreground">+{hidden} more</span>}
        </div>
      </div>
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────

/** Month calendar of open tasks by due date, with synced Google events. Drag a task to move it. */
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
  tasks: TaskWithProject[]
  googleEvents?: CalendarEvent[]
  loading?: boolean
  tasksError?: boolean
  onRetryTasks?: () => void
  eventsError?: boolean
  onRetryEvents?: () => void
  headerActions?: React.ReactNode
}) {
  const today = useToday()
  const save = useSaveTasks()
  const [now] = useState(() => new Date())
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth())
  const [selected, setSelected] = useState<DayKey | null>(null)
  const [filterProjectId, setFilterProjectId] = useState<string>('all')
  const [openId, setOpenId] = useState<string | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const isWide = useMinWidth(1024)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const projects = [...new Map(tasks.map((t) => [t.project.id, t.project])).values()]
  const datedTasks = tasks
    .filter((t) => t.dueDate && (filterProjectId === 'all' || t.project.id === filterProjectId))
    .sort(byDue)
  const tasksByDay = groupBy(datedTasks, (t) => dueDay(t.dueDate as string))
  const eventsByDay = groupBy(
    [...googleEvents].sort((a, b) => a.startTime.localeCompare(b.startTime)),
    // An all-day event is stored as midnight UTC of its day, like a due date.
    (e) => (e.allDay ? e.startTime.slice(0, 10) : toDayKey(new Date(e.startTime)))
  )

  function onDragEnd({ active, over }: DragEndEvent) {
    setDragId(null)
    const task = tasks.find((t) => t.id === active.id)
    if (!task?.dueDate || !over || over.id === dueDay(task.dueDate)) return
    save.mutate({ tasks: [task], data: { dueDate: String(over.id) } })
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

  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstDay = new Date(year, month, 1).getDay()
  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7

  const selectedTasks = (selected && tasksByDay.get(selected)) || []
  const selectedEvents = (selected && eventsByDay.get(selected)) || []
  const selectedLabel =
    selected &&
    dayKeyToLocalDate(selected).toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric'
    })
  const selectedSummary = `${plural(selectedTasks.length, 'task')} due, ${plural(selectedEvents.length, 'event')}`

  const overdueCount = today ? datedTasks.filter((t) => isOverdue(t, today)).length : 0
  const dragged = tasks.find((t) => t.id === dragId)

  const detail = (
    <DayDetail tasks={selectedTasks} events={selectedEvents} onOpenTask={(t) => setOpenId(t.id)} />
  )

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
                  const date = new Date()
                  setYear(date.getFullYear())
                  setMonth(date.getMonth())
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

              <DndContext
                sensors={sensors}
                collisionDetection={pointerWithin}
                onDragStart={(e) => setDragId(String(e.active.id))}
                onDragCancel={() => setDragId(null)}
                onDragEnd={onDragEnd}
              >
                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: totalCells }).map((_cell, i) => {
                    const dayNum = i - firstDay + 1
                    const isValid = dayNum >= 1 && dayNum <= daysInMonth
                    if (!isValid || loading) {
                      return loading && isValid ? (
                        <Skeleton
                          key={`day-${year}-${month}-${dayNum}`}
                          className="min-h-12 rounded-lg md:min-h-28"
                        />
                      ) : (
                        <div
                          // biome-ignore lint/suspicious/noArrayIndexKey: padding cells have no identity
                          key={`blank-${i}`}
                          aria-hidden
                        />
                      )
                    }

                    const day = toDayKey(new Date(year, month, dayNum))
                    return (
                      <DayCell
                        key={day}
                        day={day}
                        today={today}
                        tasks={tasksByDay.get(day) ?? []}
                        events={eventsByDay.get(day) ?? []}
                        selected={day === selected}
                        onSelect={() => setSelected(day === selected ? null : day)}
                        onOpenTask={(t) => setOpenId(t.id)}
                      />
                    )
                  })}
                </div>
                <DragOverlay>
                  {dragged && (
                    <span className="block truncate rounded border bg-card px-1.5 py-0.5 text-xs shadow-lg">
                      {dragged.title}
                    </span>
                  )}
                </DragOverlay>
              </DndContext>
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

      <TaskSheet task={tasks.find((t) => t.id === openId)} onClose={() => setOpenId(null)} />
    </div>
  )
}
