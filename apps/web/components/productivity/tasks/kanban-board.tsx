'use client'

import {
  type CollisionDetection,
  closestCorners,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core'
import {
  arrayMove,
  horizontalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { type Column, type Project, type Task, tasksApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@repo/ui/components/dropdown-menu'
import { Input } from '@repo/ui/components/input'
import { Label } from '@repo/ui/components/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@repo/ui/components/select'
import { Switch } from '@repo/ui/components/switch'
import { Textarea } from '@repo/ui/components/textarea'
import { cn } from '@repo/ui/lib/utils'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  CheckCircle2,
  GripVertical,
  Lock,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2
} from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from './confirm-dialog'
import { PRIORITIES, PriorityBadge, priorityMeta } from './priority'
import { TaskDetailModal } from './task-detail-modal'

const revealOnHover =
  'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100'

function invalidateTaskViews(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ['my-day'] })
  qc.invalidateQueries({ queryKey: ['my-day-suggestions'] })
  qc.invalidateQueries({ queryKey: ['eisenhower'] })
  qc.invalidateQueries({ queryKey: ['inbox-tasks'] })
}

// ─── Task Card ────────────────────────────────────────────────────────────────

export function TaskCard({
  task,
  overlay = false,
  onDelete,
  onOpen
}: {
  task: Task
  projectId?: string
  overlay?: boolean
  onDelete?: (task: Task) => void
  onOpen?: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: 'task', task }
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition
  }

  const isOverdue = !!task.dueDate && new Date(task.dueDate) < new Date()

  const body = (
    <>
      <p className="text-sm leading-snug font-medium">{task.title}</p>
      {task.description && (
        <p className="line-clamp-2 text-xs text-muted-foreground">{task.description}</p>
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        <PriorityBadge priority={task.priority} />
        {task.dueDate && (
          <span
            className={cn(
              'rounded-md px-1.5 py-0.5 text-xs tabular-nums',
              isOverdue ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground'
            )}
          >
            {isOverdue && <span className="sr-only">Overdue, </span>}
            {new Date(task.dueDate).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric'
            })}
          </span>
        )}
        {task.labels.map((l) => (
          <span key={l} className="rounded-md bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
            {l}
          </span>
        ))}
      </div>
    </>
  )

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'group relative rounded-lg border bg-card py-2.5 pr-8 pl-7 shadow-xs select-none',
        onOpen && 'transition-colors hover:border-input',
        isDragging && !overlay && 'opacity-40',
        overlay && 'rotate-1 shadow-lg'
      )}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Drag ${task.title}`}
        className={cn(
          'absolute top-2 left-1 flex size-6 cursor-grab items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing',
          revealOnHover
        )}
      >
        <GripVertical className="size-3.5" />
      </button>

      {onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          className="w-full space-y-1.5 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {body}
        </button>
      ) : (
        <div className="space-y-1.5">{body}</div>
      )}

      {onDelete && (
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={`Delete ${task.title}`}
          onClick={(e) => {
            e.stopPropagation()
            onDelete(task)
          }}
          className={cn(
            'absolute top-2 right-1.5 text-muted-foreground hover:text-destructive',
            revealOnHover
          )}
        >
          <Trash2 />
        </Button>
      )}
    </div>
  )
}

// ─── Add Task Inline ──────────────────────────────────────────────────────────

function AddTaskInline({
  columnId,
  columnName,
  projectId,
  onAdded
}: {
  columnId: string
  columnName: string
  projectId: string
  onAdded: (task: Task) => void
}) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState<string>('medium')

  const mutation = useMutation({
    mutationFn: () => tasksApi.createTask(projectId, { columnId, title: title.trim(), priority }),
    onSuccess: (task) => {
      onAdded(task)
      setTitle('')
      setOpen(false)
    },
    onError: () => toast.error("Couldn't add the task")
  })

  function submit() {
    if (title.trim() && !mutation.isPending) mutation.mutate()
  }

  if (!open) {
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        className="w-full justify-start text-muted-foreground"
      >
        <Plus />
        Add task
      </Button>
    )
  }

  return (
    <form
      className="space-y-2 rounded-lg border bg-card p-2"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <Textarea
        autoFocus
        aria-label={`New task in ${columnName}`}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            submit()
          }
          if (e.key === 'Escape') setOpen(false)
        }}
        placeholder="Task title"
        rows={2}
        className="min-h-0 resize-none"
      />
      <div className="flex items-center justify-between gap-2">
        <Select value={priority} onValueChange={setPriority}>
          <SelectTrigger size="sm" aria-label="Priority" className="text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PRIORITIES.map((p) => (
              <SelectItem key={p} value={p}>
                {priorityMeta(p).label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={!title.trim() || mutation.isPending}>
            Add
          </Button>
        </div>
      </div>
    </form>
  )
}

// ─── Column colour palette ────────────────────────────────────────────────────

const COLUMN_COLORS = [
  { value: '#94a3b8', name: 'Slate' },
  { value: '#f59e0b', name: 'Amber' },
  { value: '#22c55e', name: 'Green' },
  { value: '#6366f1', name: 'Indigo' },
  { value: '#ec4899', name: 'Pink' },
  { value: '#ef4444', name: 'Red' },
  { value: '#f97316', name: 'Orange' },
  { value: '#14b8a6', name: 'Teal' },
  { value: '#8b5cf6', name: 'Violet' },
  { value: '#06b6d4', name: 'Cyan' }
]

const DEFAULT_COLUMN_COLOR = '#94a3b8'

// ─── Kanban Column ────────────────────────────────────────────────────────────

function KanbanColumn({
  column,
  projectId,
  tasks,
  onTaskAdded,
  onTaskDeleted,
  onOpenTask
}: {
  column: Column
  projectId: string
  tasks: Task[]
  onTaskAdded: (colId: string, task: Task) => void
  onTaskDeleted: (colId: string, taskId: string) => void
  onOpenTask: (taskId: string) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: column.id,
    data: { type: 'column', column }
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition
  }

  const formId = useId()
  const qc = useQueryClient()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [confirmColumnDelete, setConfirmColumnDelete] = useState(false)
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null)

  const [editName, setEditName] = useState(column.name)
  const [editColor, setEditColor] = useState(column.color ?? DEFAULT_COLUMN_COLOR)
  const [editIsCompleted, setEditIsCompleted] = useState(column.isCompleted)

  useEffect(() => {
    setEditName(column.name)
    setEditColor(column.color ?? DEFAULT_COLUMN_COLOR)
    setEditIsCompleted(column.isCompleted)
  }, [column.name, column.color, column.isCompleted])

  const updateColumnMutation = useMutation({
    mutationFn: (input: { name?: string; color?: string; isCompleted?: boolean }) =>
      tasksApi.updateColumn(projectId, column.id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['project', projectId] }),
    onError: () => toast.error("Couldn't update the column")
  })

  const deleteColumnMutation = useMutation({
    mutationFn: () => tasksApi.deleteColumn(projectId, column.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project', projectId] })
      qc.invalidateQueries({ queryKey: ['projects'] })
      invalidateTaskViews(qc)
    },
    onError: () => toast.error("Couldn't delete the column")
  })

  const deleteTaskMutation = useMutation({
    mutationFn: (taskId: string) => tasksApi.deleteTask(projectId, taskId),
    onSuccess: (_, taskId) => {
      onTaskDeleted(column.id, taskId)
      qc.invalidateQueries({ queryKey: ['project', projectId] })
      invalidateTaskViews(qc)
    },
    onError: () => toast.error("Couldn't delete the task")
  })

  function saveEdit() {
    updateColumnMutation.mutate({
      name: editName.trim() || column.name,
      color: editColor,
      isCompleted: editIsCompleted
    })
    setDropdownOpen(false)
  }

  const taskIds = tasks.map((t) => t.id)
  const color = column.color ?? DEFAULT_COLUMN_COLOR

  return (
    <section
      ref={setNodeRef}
      style={style}
      aria-label={column.name}
      className={cn(
        'flex max-h-full w-72 shrink-0 flex-col rounded-xl border bg-surface-sunken',
        isDragging && 'opacity-50'
      )}
    >
      <div className="flex items-center gap-2 py-2 pr-2 pl-1.5">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Drag column ${column.name}`}
          className="flex size-6 cursor-grab items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
        >
          <GripVertical className="size-4" />
        </button>

        <span className="size-2 shrink-0 rounded-full" style={{ background: color }} aria-hidden />
        <h2 className="flex-1 truncate text-sm font-semibold">{column.name}</h2>

        {column.isCompleted && (
          <span
            className="inline-flex items-center gap-1 text-xs font-medium text-success"
            title="Tasks in this column count as done"
          >
            <CheckCircle2 className="size-3.5" aria-hidden />
            Done
          </span>
        )}

        <span className="text-xs font-medium text-muted-foreground tabular-nums">
          {tasks.length}
          <span className="sr-only"> tasks</span>
        </span>

        <DropdownMenu open={dropdownOpen} onOpenChange={setDropdownOpen}>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={`Actions for column ${column.name}`}
              className="text-muted-foreground"
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <Pencil />
                Edit column
              </DropdownMenuSubTrigger>
              <DropdownMenuPortal>
                <DropdownMenuSubContent
                  className="w-64 p-3"
                  onInteractOutside={(e) => e.preventDefault()}
                  onPointerDownOutside={(e) => e.preventDefault()}
                >
                  <form
                    className="space-y-3"
                    onSubmit={(e) => {
                      e.preventDefault()
                      saveEdit()
                    }}
                  >
                    <div className="space-y-1.5">
                      <Label htmlFor={`${formId}-name`} className="text-xs">
                        Column name
                      </Label>
                      <Input
                        id={`${formId}-name`}
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onKeyDown={(e) => {
                          e.stopPropagation()
                          if (e.key === 'Escape') setDropdownOpen(false)
                        }}
                        className="h-8"
                      />
                    </div>

                    <fieldset className="space-y-1.5">
                      <legend className="mb-1.5 text-xs font-medium">Colour</legend>
                      <div className="flex flex-wrap gap-1.5">
                        {COLUMN_COLORS.map((c) => (
                          <button
                            key={c.value}
                            type="button"
                            aria-label={c.name}
                            aria-pressed={editColor === c.value}
                            onClick={() => setEditColor(c.value)}
                            className={cn(
                              'size-5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-popover',
                              editColor === c.value &&
                                'ring-2 ring-foreground ring-offset-1 ring-offset-popover'
                            )}
                            style={{ background: c.value }}
                          />
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          aria-label="Custom colour"
                          value={editColor}
                          onChange={(e) => setEditColor(e.target.value)}
                          className="size-6 cursor-pointer rounded-md border bg-transparent p-0"
                        />
                        <Input
                          aria-label="Hex colour"
                          value={editColor}
                          onChange={(e) => setEditColor(e.target.value)}
                          onKeyDown={(e) => e.stopPropagation()}
                          className="h-7 flex-1 font-mono text-xs md:text-xs"
                          placeholder="#000000"
                          maxLength={7}
                        />
                      </div>
                    </fieldset>

                    <div className="flex items-center justify-between gap-3 rounded-lg border bg-surface-sunken px-2.5 py-2">
                      <div className="space-y-0.5">
                        <Label htmlFor={`${formId}-done`} className="text-xs">
                          Counts as done
                        </Label>
                        <p className="text-xs text-muted-foreground">Tasks here are completed</p>
                      </div>
                      <Switch
                        id={`${formId}-done`}
                        checked={editIsCompleted}
                        onCheckedChange={setEditIsCompleted}
                      />
                    </div>

                    <div className="flex gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => setDropdownOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        size="sm"
                        className="flex-1"
                        disabled={updateColumnMutation.isPending}
                      >
                        {updateColumnMutation.isPending ? 'Saving…' : 'Save'}
                      </Button>
                    </div>
                  </form>
                </DropdownMenuSubContent>
              </DropdownMenuPortal>
            </DropdownMenuSub>

            <DropdownMenuSeparator />

            {column.isCompleted ? (
              <DropdownMenuItem disabled>
                <Lock />
                Done column can't be deleted
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirmColumnDelete(true)}>
                <Trash2 />
                Delete column
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="min-h-16 flex-1 space-y-2 overflow-y-auto px-2 pb-2">
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              projectId={projectId}
              onDelete={setTaskToDelete}
              onOpen={() => onOpenTask(task.id)}
            />
          ))}
        </SortableContext>
        {tasks.length === 0 && (
          <p className="rounded-lg border border-dashed px-3 py-5 text-center text-xs text-muted-foreground">
            No tasks. Drop one here or add one below.
          </p>
        )}
      </div>

      <div className="border-t p-2">
        <AddTaskInline
          columnId={column.id}
          columnName={column.name}
          projectId={projectId}
          onAdded={(task) => onTaskAdded(column.id, task)}
        />
      </div>

      <ConfirmDialog
        open={confirmColumnDelete}
        onOpenChange={setConfirmColumnDelete}
        title={`Delete column "${column.name}"?`}
        description={
          tasks.length
            ? `Its ${tasks.length} task${tasks.length !== 1 ? 's' : ''} will be deleted too. This can't be undone.`
            : "This can't be undone."
        }
        confirmLabel="Delete column"
        onConfirm={() => deleteColumnMutation.mutate()}
      />
      <ConfirmDialog
        open={!!taskToDelete}
        onOpenChange={(open) => {
          if (!open) setTaskToDelete(null)
        }}
        title="Delete this task?"
        description={
          taskToDelete
            ? `"${taskToDelete.title}" will be deleted. This can't be undone.`
            : undefined
        }
        confirmLabel="Delete task"
        onConfirm={() => {
          if (taskToDelete) deleteTaskMutation.mutate(taskToDelete.id)
          setTaskToDelete(null)
        }}
      />
    </section>
  )
}

// ─── Board State helpers ───────────────────────────────────────────────────────

export type BoardState = { [columnId: string]: Task[] }

function buildBoardState(columns: Column[]): BoardState {
  const state: BoardState = {}
  for (const col of columns) {
    state[col.id] = [...(col.tasks ?? [])].sort((a, b) => a.position - b.position)
  }
  return state
}

function sortColumns(columns: Column[]) {
  return [...columns].sort((a, b) => a.position - b.position)
}

type Snapshot = { columns: Column[]; boardState: BoardState }

// ─── Kanban Board (main) ──────────────────────────────────────────────────────

export function KanbanBoard({
  project,
  registerColumnAdded
}: {
  project: Project
  registerColumnAdded?: (fn: (col: Column) => void) => void
}) {
  const qc = useQueryClient()
  // Local copies so drags feel instant; they re-sync whenever the project query refetches.
  const [columns, setColumns] = useState<Column[]>(() => sortColumns(project.columns))
  const [boardState, setBoardState] = useState<BoardState>(() => buildBoardState(project.columns))
  const [openTaskId, setOpenTaskId] = useState<string | null>(null)

  const [activeId, setActiveId] = useState<string | null>(null)
  const [activeType, setActiveType] = useState<'task' | 'column' | null>(null)
  const [activeTask, setActiveTask] = useState<Task | null>(null)
  const dragSourceColRef = useRef<string | null>(null)
  const snapshotRef = useRef<Snapshot | null>(null)
  const draggingRef = useRef(false)

  useEffect(() => {
    if (draggingRef.current) return
    setColumns(sortColumns(project.columns))
    setBoardState(buildBoardState(project.columns))
  }, [project])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const restore = useCallback((snapshot: Snapshot | null | undefined) => {
    if (!snapshot) return
    setColumns(snapshot.columns)
    setBoardState(snapshot.boardState)
  }, [])

  const moveTaskMutation = useMutation({
    mutationFn: ({
      taskId,
      columnId,
      position
    }: {
      taskId: string
      columnId: string
      position: number
    }) => tasksApi.moveTask(project.id, taskId, { columnId, position }),
    onMutate: () => ({ snapshot: snapshotRef.current }),
    onError: (_err, _vars, ctx) => {
      restore(ctx?.snapshot)
      toast.error("Couldn't move the task")
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['project', project.id] })
      invalidateTaskViews(qc)
    }
  })

  const reorderColumnsMutation = useMutation({
    mutationFn: (columnIds: string[]) => tasksApi.reorderColumns(project.id, columnIds),
    onMutate: () => ({ snapshot: snapshotRef.current }),
    onError: (_err, _vars, ctx) => {
      restore(ctx?.snapshot)
      toast.error("Couldn't reorder the columns")
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['project', project.id] })
  })

  const findColumnOfTask = useCallback(
    (taskId: string) =>
      Object.entries(boardState).find(([, tasks]) => tasks.some((t) => t.id === taskId))?.[0],
    [boardState]
  )

  const customCollisionDetection: CollisionDetection = useCallback((args) => {
    const activeType = args.active.data.current?.type
    if (activeType === 'column') {
      const filteredContainers = args.droppableContainers.filter(
        (container) => container.data.current?.type === 'column'
      )
      return closestCorners({
        ...args,
        droppableContainers: filteredContainers
      })
    }
    return closestCorners(args)
  }, [])

  const resetDrag = useCallback(() => {
    setActiveId(null)
    setActiveType(null)
    setActiveTask(null)
    dragSourceColRef.current = null
    draggingRef.current = false
  }, [])

  const onDragStart = useCallback(
    ({ active }: DragStartEvent) => {
      const data = active.data.current
      draggingRef.current = true
      snapshotRef.current = { columns, boardState }
      setActiveId(active.id as string)
      if (data?.type === 'column') {
        setActiveType('column')
        dragSourceColRef.current = null
      } else if (data?.type === 'task') {
        setActiveType('task')
        setActiveTask(data.task as Task)
        dragSourceColRef.current = (data.task as Task).columnId
      }
    },
    [columns, boardState]
  )

  const onDragOver = useCallback(
    ({ active, over }: DragOverEvent) => {
      if (!over || activeType !== 'task') return

      const activeColId = findColumnOfTask(active.id as string)
      const overData = over.data.current

      let overColId: string
      if (overData?.type === 'column') {
        overColId = over.id as string
      } else if (overData?.type === 'task') {
        overColId = findColumnOfTask(over.id as string) ?? ''
      } else {
        return
      }

      if (!activeColId || !overColId || activeColId === overColId) return

      setBoardState((prev) => {
        const activeTasks = prev[activeColId] ?? []
        const overTasks = prev[overColId] ?? []
        const task = activeTasks.find((t) => t.id === active.id)
        if (!task) return prev
        return {
          ...prev,
          [activeColId]: activeTasks.filter((t) => t.id !== active.id),
          [overColId]: [...overTasks, { ...task, columnId: overColId }]
        }
      })
    },
    [activeType, findColumnOfTask]
  )

  const onDragCancel = useCallback(() => {
    restore(snapshotRef.current)
    resetDrag()
  }, [restore, resetDrag])

  const onDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      const type = activeType
      const sourceColId = dragSourceColRef.current
      resetDrag()

      if (!over) {
        restore(snapshotRef.current)
        return
      }

      if (type === 'column') {
        const oldIdx = columns.findIndex((c) => c.id === active.id)
        const newIdx = columns.findIndex((c) => c.id === over.id)
        if (oldIdx !== newIdx && oldIdx !== -1 && newIdx !== -1) {
          const reordered = arrayMove(columns, oldIdx, newIdx)
          setColumns(reordered)
          reorderColumnsMutation.mutate(reordered.map((c) => c.id))
        }
        return
      }

      if (type === 'task') {
        const overData = over.data.current

        let targetColId: string | undefined
        if (overData?.type === 'column') {
          targetColId = over.id as string
        } else if (overData?.type === 'task') {
          targetColId = (overData.task as Task)?.columnId
        }

        if (!targetColId || !sourceColId) {
          restore(snapshotRef.current)
          return
        }

        if (sourceColId !== targetColId) {
          const targetColTasks = boardState[targetColId] ?? []
          const overIdx =
            overData?.type === 'task' ? targetColTasks.findIndex((t) => t.id === over.id) : -1
          const position = overIdx >= 0 ? overIdx : targetColTasks.length
          moveTaskMutation.mutate({
            taskId: active.id as string,
            columnId: targetColId,
            position
          })
        } else {
          const colTasks = boardState[targetColId] ?? []
          const oldIdx = colTasks.findIndex((t) => t.id === active.id)
          const newIdx = colTasks.findIndex((t) => t.id === over.id)
          if (oldIdx !== -1 && newIdx !== -1 && oldIdx !== newIdx) {
            const reordered = arrayMove(colTasks, oldIdx, newIdx)
            setBoardState((prev) => ({ ...prev, [targetColId]: reordered }))
            moveTaskMutation.mutate({
              taskId: active.id as string,
              columnId: targetColId,
              position: newIdx
            })
          }
        }
      }
    },
    [activeType, columns, boardState, moveTaskMutation, reorderColumnsMutation, resetDrag, restore]
  )

  const handleTaskAdded = useCallback(
    (colId: string, task: Task) => {
      setBoardState((prev) => ({ ...prev, [colId]: [...(prev[colId] ?? []), task] }))
      qc.invalidateQueries({ queryKey: ['project', project.id] })
    },
    [project.id, qc]
  )

  const handleTaskDeleted = useCallback(
    (colId: string, taskId: string) => {
      setBoardState((prev) => ({
        ...prev,
        [colId]: (prev[colId] ?? []).filter((t) => t.id !== taskId)
      }))
      if (openTaskId === taskId) setOpenTaskId(null)
    },
    [openTaskId]
  )

  const handleColumnAdded = useCallback((col: Column) => {
    setColumns((prev) => [...prev, col])
    setBoardState((prev) => ({ ...prev, [col.id]: [] }))
  }, [])

  useEffect(() => {
    registerColumnAdded?.(handleColumnAdded)
  }, [registerColumnAdded, handleColumnAdded])

  const columnIds = columns.map((c) => c.id)

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={customCollisionDetection}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={onDragCancel}
      >
        <div className="flex h-full items-start gap-3 overflow-x-auto px-4 py-4 sm:px-6 lg:px-8">
          <SortableContext items={columnIds} strategy={horizontalListSortingStrategy}>
            {columns.map((col) => (
              <KanbanColumn
                key={col.id}
                column={col}
                projectId={project.id}
                tasks={boardState[col.id] ?? []}
                onTaskAdded={handleTaskAdded}
                onTaskDeleted={handleTaskDeleted}
                onOpenTask={(id) => setOpenTaskId(id)}
              />
            ))}
          </SortableContext>
        </div>

        <DragOverlay>
          {activeType === 'task' && activeTask ? (
            <TaskCard task={activeTask} projectId={project.id} overlay />
          ) : activeType === 'column' && activeId ? (
            <div className="flex h-14 w-72 items-center rounded-xl border bg-surface-sunken px-4 shadow-lg">
              <span className="text-sm font-semibold">
                {columns.find((c) => c.id === activeId)?.name}
              </span>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {openTaskId && (
        <TaskDetailModal
          taskId={openTaskId}
          project={project}
          onClose={() => setOpenTaskId(null)}
          onDeleted={(taskId) => {
            const colId = Object.entries(boardState).find(([, tasks]) =>
              tasks.some((t) => t.id === taskId)
            )?.[0]
            if (colId) handleTaskDeleted(colId, taskId)
          }}
          onUpdated={(updated) => {
            setBoardState((prev) => {
              const newState = { ...prev }
              const currentColId = Object.entries(prev).find(([, tasks]) =>
                tasks.some((t) => t.id === updated.id)
              )?.[0]
              for (const colId of Object.keys(newState)) {
                newState[colId] = (newState[colId] ?? []).map((t) =>
                  t.id === updated.id ? { ...t, ...updated } : t
                )
              }
              if (currentColId && updated.columnId !== currentColId) {
                for (const colId of Object.keys(newState)) {
                  newState[colId] = (newState[colId] ?? []).filter((t) => t.id !== updated.id)
                }
                newState[updated.columnId] = [...(newState[updated.columnId] ?? []), updated]
              }
              return newState
            })
          }}
        />
      )}
    </>
  )
}
