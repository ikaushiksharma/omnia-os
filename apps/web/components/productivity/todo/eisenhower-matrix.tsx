'use client'

import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors
} from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { type TaskWithProject, tasksApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@repo/ui/components/dropdown-menu'
import { pageGutter } from '@repo/ui/components/page-header'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@repo/ui/components/select'
import { Skeleton } from '@repo/ui/components/skeleton'
import { ErrorState } from '@repo/ui/components/state'
import { cn } from '@repo/ui/lib/utils'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, Archive, Calendar, MoreHorizontal, Pencil, Users } from 'lucide-react'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { QuickAddBar } from './quick-add-bar'
import { TaskEditSheet } from './task-edit-sheet'

// ── Quadrant config ───────────────────────────────────────────────────────────

type QuadrantId = 'do-first' | 'schedule' | 'delegate' | 'eliminate'

interface Quadrant {
  id: QuadrantId
  label: string
  subtitle: string
  isUrgent: boolean
  isImportant: boolean
  /** Ordinal ramp, most pressing quadrant gets the strongest step. */
  color: string
  Icon: React.ElementType
}

const QUADRANTS: Quadrant[] = [
  {
    id: 'do-first',
    label: 'Do first',
    subtitle: 'Urgent and important',
    isUrgent: true,
    isImportant: true,
    color: 'var(--viz-ord-4)',
    Icon: AlertCircle
  },
  {
    id: 'schedule',
    label: 'Schedule',
    subtitle: 'Important, not urgent',
    isUrgent: false,
    isImportant: true,
    color: 'var(--viz-ord-3)',
    Icon: Calendar
  },
  {
    id: 'delegate',
    label: 'Delegate',
    subtitle: 'Urgent, not important',
    isUrgent: true,
    isImportant: false,
    color: 'var(--viz-ord-2)',
    Icon: Users
  },
  {
    id: 'eliminate',
    label: 'Eliminate',
    subtitle: 'Neither urgent nor important',
    isUrgent: false,
    isImportant: false,
    color: 'var(--viz-ord-1)',
    Icon: Archive
  }
]

function quadrantOf(task: Pick<TaskWithProject, 'isUrgent' | 'isImportant'>) {
  return QUADRANTS.find((q) => q.isUrgent === task.isUrgent && q.isImportant === task.isImportant)
}

type MoveFn = (task: TaskWithProject, quadrant: Quadrant) => void

// ── Draggable task card ────────────────────────────────────────────────────────

function DraggableTaskCard({
  task,
  isDragging,
  onMove
}: {
  task: TaskWithProject
  isDragging?: boolean
  onMove: MoveFn
}) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id: task.id })
  const [editOpen, setEditOpen] = useState(false)
  const current = quadrantOf(task)

  const style = transform ? { transform: CSS.Translate.toString(transform) } : undefined

  return (
    <>
      <div
        ref={setNodeRef}
        style={style}
        {...listeners}
        {...attributes}
        className={cn(
          'group flex cursor-grab items-start gap-2 rounded-lg border bg-card py-2 pr-1 pl-3 text-left select-none active:cursor-grabbing',
          'transition-colors hover:border-input focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none',
          isDragging && 'opacity-40'
        )}
      >
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm leading-snug font-medium">{task.title}</p>
          <div className="mt-1 flex items-center gap-1.5">
            <span
              className="size-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: task.project.color }}
              aria-hidden
            />
            <span className="truncate text-xs text-muted-foreground">{task.project.name}</span>
            {task.dueDate && (
              <span className="ml-auto shrink-0 text-xs text-muted-foreground tabular-nums">
                {new Date(task.dueDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}
              </span>
            )}
          </div>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={`Actions for ${task.title}`}
              onPointerDown={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              className="shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100"
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onSelect={() => setEditOpen(true)}>
              <Pencil />
              Edit task
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs text-muted-foreground">Move to</DropdownMenuLabel>
            {QUADRANTS.map((q) => (
              <DropdownMenuItem
                key={q.id}
                disabled={q.id === current?.id}
                onSelect={() => onMove(task, q)}
              >
                <q.Icon style={{ color: q.color }} />
                {q.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <TaskEditSheet task={task} open={editOpen} onOpenChange={setEditOpen} />
    </>
  )
}

// ── Overlay card (shown while dragging) ─────────────────────────────────────

function TaskOverlayCard({ task }: { task: TaskWithProject }) {
  return (
    <div className="w-56 rounded-lg border border-primary/50 bg-card px-3 py-2 shadow-lg">
      <p className="line-clamp-2 text-sm leading-snug font-medium">{task.title}</p>
    </div>
  )
}

// ── Droppable quadrant ────────────────────────────────────────────────────────

function QuadrantPanel({
  quadrant,
  tasks,
  activeId,
  onMove
}: {
  quadrant: Quadrant
  tasks: TaskWithProject[]
  activeId: string | null
  onMove: MoveFn
}) {
  const { setNodeRef, isOver } = useDroppable({ id: quadrant.id })
  const { Icon } = quadrant
  const headingId = `quadrant-${quadrant.id}`

  return (
    <section
      ref={setNodeRef}
      aria-labelledby={headingId}
      className={cn(
        'flex min-h-48 flex-col rounded-xl border bg-surface-sunken p-3 transition-colors',
        isOver && 'border-primary/60 bg-muted'
      )}
    >
      <div className="mb-3 flex items-start gap-2 px-1">
        <Icon className="mt-0.5 size-4 shrink-0" style={{ color: quadrant.color }} aria-hidden />
        <div className="min-w-0">
          <h2 id={headingId} className="text-sm font-semibold">
            {quadrant.label}
          </h2>
          <p className="text-xs text-muted-foreground">{quadrant.subtitle}</p>
        </div>
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">
          {tasks.length}
          <span className="sr-only"> tasks</span>
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-1.5">
        {tasks.map((task) => (
          <DraggableTaskCard
            key={task.id}
            task={task}
            isDragging={activeId === task.id}
            onMove={onMove}
          />
        ))}
        {tasks.length === 0 && (
          <div
            className={cn(
              'flex min-h-24 flex-1 items-center justify-center rounded-lg border border-dashed px-4 text-center',
              isOver && 'border-primary/60'
            )}
          >
            <p className="text-xs text-muted-foreground">
              Nothing here. Drag a task in or use Move to on a card.
            </p>
          </div>
        )}
      </div>
    </section>
  )
}

// ── Main view ─────────────────────────────────────────────────────────────────

export function EisenhowerMatrix() {
  const qc = useQueryClient()
  const [activeId, setActiveId] = useState<string | null>(null)
  const [addTo, setAddTo] = useState<QuadrantId>('do-first')

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  )

  const {
    data: tasks = [],
    isLoading,
    isError,
    refetch
  } = useQuery({
    queryKey: ['eisenhower'],
    queryFn: tasksApi.getEisenhowerTasks
  })

  const updateMatrix = useMutation({
    mutationFn: ({
      task,
      isUrgent,
      isImportant
    }: {
      task: TaskWithProject
      isUrgent: boolean
      isImportant: boolean
    }) => tasksApi.updateTask(task.projectId, task.id, { isUrgent, isImportant }),
    onMutate: async ({ task, isUrgent, isImportant }) => {
      await qc.cancelQueries({ queryKey: ['eisenhower'] })
      const prev = qc.getQueryData<TaskWithProject[]>(['eisenhower'])
      qc.setQueryData<TaskWithProject[]>(['eisenhower'], (old = []) =>
        old.map((t) => (t.id === task.id ? { ...t, isUrgent, isImportant } : t))
      )
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(['eisenhower'], ctx.prev)
      toast.error("Couldn't move the task. Try again.")
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['eisenhower'] })
  })

  const moveTask = useCallback<MoveFn>(
    (task, quadrant) => {
      if (task.isUrgent === quadrant.isUrgent && task.isImportant === quadrant.isImportant) return
      updateMatrix.mutate({ task, isUrgent: quadrant.isUrgent, isImportant: quadrant.isImportant })
    },
    [updateMatrix]
  )

  const activeTask = activeId ? tasks.find((t) => t.id === activeId) : null

  const handleDragStart = useCallback((e: DragStartEvent) => {
    setActiveId(String(e.active.id))
  }, [])

  const handleDragEnd = useCallback(
    (e: DragEndEvent) => {
      setActiveId(null)
      const { active, over } = e
      if (!over) return
      const task = tasks.find((t) => t.id === active.id)
      const quadrant = QUADRANTS.find((q) => q.id === over.id)
      if (task && quadrant) moveTask(task, quadrant)
    },
    [tasks, moveTask]
  )

  const addQuadrant = QUADRANTS.find((q) => q.id === addTo) ?? QUADRANTS[0]

  return (
    <div className={cn('flex flex-col gap-4 pb-8', pageGutter)}>
      <QuickAddBar
        placeholder="Add a personal task"
        defaults={{ isUrgent: addQuadrant?.isUrgent, isImportant: addQuadrant?.isImportant }}
        accessory={
          <Select value={addTo} onValueChange={(v) => setAddTo(v as QuadrantId)}>
            <SelectTrigger size="sm" aria-label="Add to quadrant" className="w-36 shrink-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {QUADRANTS.map((q) => (
                <SelectItem key={q.id} value={q.id}>
                  {q.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {QUADRANTS.map((q) => (
            <Skeleton key={q.id} className="min-h-48 rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          title="Couldn't load the matrix"
          onRetry={() => refetch()}
          className="rounded-xl border"
        />
      ) : (
        <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
          <div className="grid gap-3 sm:grid-cols-2">
            {QUADRANTS.map((q) => (
              <QuadrantPanel
                key={q.id}
                quadrant={q}
                tasks={tasks.filter(
                  (t) => t.isUrgent === q.isUrgent && t.isImportant === q.isImportant
                )}
                activeId={activeId}
                onMove={moveTask}
              />
            ))}
          </div>
          <DragOverlay>{activeTask && <TaskOverlayCard task={activeTask} />}</DragOverlay>
        </DndContext>
      )}
    </div>
  )
}
