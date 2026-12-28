'use client'

import { closestCenter, DndContext, type DragEndEvent } from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { TaskWithProject } from '@repo/api-client'
import { type DayKey, toDayKey } from '@repo/core'
import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import { pageGutter } from '@repo/ui/components/page-header'
import { EmptyState, ErrorState, LoadingRows } from '@repo/ui/components/state'
import { cn } from '@repo/ui/lib/utils'
import {
  CheckCircle2,
  ChevronRight,
  GripVertical,
  History,
  Inbox,
  Plus,
  RotateCcw,
  Search,
  Sun
} from 'lucide-react'
import { type ElementType, type ReactNode, useState } from 'react'
import { Meter } from '@/components/dashboard/shared'
import { useListMotion } from '@/lib/hooks/use-list-motion'
import { useSortSensors } from '@/lib/hooks/use-sort-sensors'
import { useToday } from '@/lib/hooks/use-today'
import { QuickAddBar } from './quick-add-bar'
import { DueBadge, TaskRow } from './task-row'
import { splitDay } from './task-views'
import {
  isUnsaved,
  useCompletedTasks,
  useOpenTasks,
  useOrderMyDay,
  useSaveTasks
} from './use-tasks'

function Section({
  icon: Icon,
  title,
  action,
  children
}: {
  icon: ElementType
  title: ReactNode
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="space-y-2">
      <div className="flex min-h-7 items-center justify-between gap-3">
        <h2 className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Icon className="size-3.5" aria-hidden />
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function SortableRow({ task, today }: { task: TaskWithProject; today: DayKey }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({
    id: task.id,
    disabled: isUnsaved(task),
    // Rows also slide when one above them is finished or added, not only while dragging.
    animateLayoutChanges: () => true
  })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(isDragging && 'relative z-10 shadow-lg')}
    >
      <TaskRow
        task={task}
        today={today}
        handle={
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={`Reorder ${task.title}`}
            className="-ml-1.5 flex size-6 shrink-0 cursor-grab touch-none items-center justify-center rounded text-muted-foreground/60 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 active:cursor-grabbing"
          >
            <GripVertical className="size-3.5" />
          </button>
        }
      />
    </li>
  )
}

function PlannedList({ tasks, today }: { tasks: TaskWithProject[]; today: DayKey }) {
  const sensors = useSortSensors()
  const order = useOrderMyDay()
  const ids = tasks.map((t) => t.id)

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const next = arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id)))
    order.mutate(next.filter((id) => !isUnsaved({ id })))
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul className="flex flex-col gap-1.5">
          {tasks.map((task) => (
            <SortableRow key={task.id} task={task} today={today} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  )
}

function CompletedList({ tasks }: { tasks: TaskWithProject[] }) {
  const [open, setOpen] = useState(false)
  const save = useSaveTasks()
  if (tasks.length === 0) return null
  return (
    <section className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-7 items-center gap-1.5 rounded text-xs font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <ChevronRight
          className={cn('size-3.5 transition-transform', open && 'rotate-90')}
          aria-hidden
        />
        Completed in the last 7 days
        <span className="tabular-nums">({tasks.length})</span>
      </button>
      {open && (
        <ul className="flex flex-col gap-1.5">
          {tasks.map((task) => (
            <li
              key={task.id}
              className="flex items-center gap-3 rounded-lg border bg-surface-sunken py-1.5 pr-2 pl-3"
            >
              <CheckCircle2 className="size-[18px] shrink-0 text-success" aria-hidden />
              <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground line-through">
                {task.title}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                {task.completedAt &&
                  new Date(task.completedAt).toLocaleString(undefined, {
                    weekday: 'short',
                    hour: 'numeric',
                    minute: '2-digit'
                  })}
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-muted-foreground"
                onClick={() => save.mutate({ tasks: [task], data: { completedAt: null } })}
                aria-label={`Reopen ${task.title}`}
                title="Reopen"
              >
                <RotateCcw />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Everything not planned yet, soonest due first, one click away from today. */
function PlanPanel({ tasks, today }: { tasks: TaskWithProject[]; today: DayKey }) {
  const save = useSaveTasks()
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()
  const list = useListMotion<HTMLUListElement>(tasks.length, query !== '')
  const shown = tasks.filter((t) => t.title.toLowerCase().includes(query))

  return (
    <section aria-label="Plan your day" className="rounded-2xl border bg-card shadow-card">
      <div className="space-y-3 border-b p-4">
        <div>
          <h2 className="text-sm font-semibold">Plan your day</h2>
          <p className="text-xs text-muted-foreground">Open tasks you haven't planned yet.</p>
        </div>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            aria-label="Search tasks to plan"
            placeholder="Search tasks"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>
      {shown.length === 0 ? (
        <EmptyState
          compact
          icon={Inbox}
          title={query ? 'No matching tasks' : 'Nothing left to plan'}
        />
      ) : (
        <ul ref={list} className="relative max-h-[60dvh] overflow-y-auto p-1.5">
          {shown.map((task) => (
            <li key={task.id}>
              <button
                type="button"
                disabled={isUnsaved(task)}
                onClick={() =>
                  save.mutate({ tasks: [task], data: { myDayDate: new Date().toISOString() } })
                }
                aria-label={`Add ${task.title} to My Day`}
                className="group flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors outline-none hover:bg-muted focus-visible:bg-muted"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{task.title}</span>
                  <span className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                    <span
                      className="size-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: task.project.color }}
                      aria-hidden
                    />
                    <span className="truncate">{task.project.name}</span>
                    <DueBadge task={task} today={today} />
                  </span>
                </span>
                <Plus
                  className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground"
                  aria-hidden
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function MyDayView() {
  const today = useToday()
  const { data: open = [], isPending, isError, refetch } = useOpenTasks()
  const { data: completed = [] } = useCompletedTasks()
  const save = useSaveTasks()
  const { planned, leftOver, toPlan } = splitDay(open, today ?? '')
  const leftOverList = useListMotion<HTMLUListElement>(leftOver.length)

  if (isError && open.length === 0) {
    return (
      <div className={pageGutter}>
        <ErrorState
          title="Couldn't load your tasks"
          onRetry={() => refetch()}
          className="rounded-xl border"
        />
      </div>
    )
  }

  const doneToday = completed.filter(
    (t) => t.completedAt && toDayKey(new Date(t.completedAt)) === today
  ).length
  const total = planned.length + doneToday

  return (
    <div
      className={cn(
        'grid items-start gap-6 pb-10 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_23rem]',
        pageGutter
      )}
    >
      <div className="min-w-0 space-y-6">
        <QuickAddBar planToday />
        {isPending || !today ? (
          <LoadingRows rows={5} label="Loading today's tasks" />
        ) : (
          <>
            {leftOver.length > 0 && (
              <Section
                icon={History}
                title={`Left over (${leftOver.length})`}
                action={
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() =>
                      save.mutate({
                        tasks: leftOver,
                        data: { myDayDate: new Date().toISOString() }
                      })
                    }
                  >
                    <Sun />
                    Move all to today
                  </Button>
                }
              >
                <ul ref={leftOverList} className="flex flex-col gap-1.5">
                  {leftOver.map((task) => (
                    <li key={task.id}>
                      <TaskRow task={task} today={today} />
                    </li>
                  ))}
                </ul>
              </Section>
            )}
            <Section
              icon={Sun}
              title="Today"
              action={
                total > 0 && (
                  <span className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
                    {doneToday} of {total} done
                    <Meter
                      value={doneToday}
                      max={total}
                      color="var(--success)"
                      className="h-1.5 w-20"
                      label="Tasks done today"
                    />
                  </span>
                )
              }
            >
              {planned.length > 0 ? (
                <PlannedList tasks={planned} today={today} />
              ) : (
                <EmptyState
                  compact
                  icon={doneToday > 0 ? CheckCircle2 : Sun}
                  title={doneToday > 0 ? 'All done for today' : 'Nothing planned for today'}
                  description="Type above to add a task, or pick one from Plan your day."
                  className="rounded-xl border border-dashed"
                />
              )}
            </Section>
          </>
        )}
        <CompletedList tasks={completed} />
      </div>
      <aside className="min-w-0 lg:sticky lg:top-4">
        {today && !isPending && <PlanPanel tasks={toPlan} today={today} />}
      </aside>
    </div>
  )
}
