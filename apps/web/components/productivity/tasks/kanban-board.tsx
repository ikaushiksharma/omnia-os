'use client'

import {
  type CollisionDetection,
  closestCorners,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core'
import {
  arrayMove,
  horizontalListSortingStrategy,
  SortableContext,
  useSortable,
  verticalListSortingStrategy
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { type Column, type Project, type Task, tasksApi } from '@repo/api-client'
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
import { cn } from '@repo/ui/lib/utils'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Flag, GripVertical, Lock, MoreHorizontal, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { TaskDetailModal } from './task-detail-modal'

// ─── Priority config ──────────────────────────────────────────────────────────

const PRIORITY = {
  urgent: { label: 'Urgent', color: 'text-red-500', bg: 'bg-red-500/10' },
  high: { label: 'High', color: 'text-orange-500', bg: 'bg-orange-500/10' },
  medium: { label: 'Medium', color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
  low: { label: 'Low', color: 'text-green-500', bg: 'bg-green-500/10' }
} as const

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
  onDelete?: (taskId: string) => void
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

  const p = PRIORITY[task.priority as keyof typeof PRIORITY] ?? PRIORITY.medium
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date()

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'group relative rounded-xl border border-border/40 bg-card/80 p-3 shadow-sm select-none',
        onOpen && 'hover:border-border/70 hover:shadow-md',
        isDragging && !overlay && 'opacity-40',
        overlay && 'rotate-1 shadow-xl opacity-95'
      )}
    >
      {/* drag handle */}
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="absolute left-1.5 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-40 hover:opacity-80! cursor-grab active:cursor-grabbing text-muted-foreground p-0.5 transition-opacity"
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>

      {/* card body — clickable to open detail */}
      {onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          className="ml-3 w-[calc(100%-1.75rem)] space-y-1.5 text-left"
        >
          <p className="text-sm leading-snug font-medium">{task.title}</p>
          {task.description && (
            <p className="text-[11px] text-muted-foreground line-clamp-2">{task.description}</p>
          )}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={cn(
                'inline-flex items-center gap-0.5 text-[10px] font-medium rounded px-1 py-0.5',
                p.bg,
                p.color
              )}
            >
              <Flag className="h-2.5 w-2.5" />
              {p.label}
            </span>
            {task.dueDate && (
              <span
                className={cn(
                  'text-[10px] rounded px-1 py-0.5',
                  isOverdue ? 'bg-red-500/10 text-red-500' : 'bg-muted/50 text-muted-foreground'
                )}
              >
                {new Date(task.dueDate).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric'
                })}
              </span>
            )}
            {task.labels.map((l) => (
              <span
                key={l}
                className="text-[10px] rounded px-1 py-0.5 bg-primary/10 text-primary/80"
              >
                {l}
              </span>
            ))}
          </div>
        </button>
      ) : (
        <div className="ml-3 space-y-1.5">
          <p className="text-sm leading-snug font-medium">{task.title}</p>
          {task.description && (
            <p className="text-[11px] text-muted-foreground line-clamp-2">{task.description}</p>
          )}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={cn(
                'inline-flex items-center gap-0.5 text-[10px] font-medium rounded px-1 py-0.5',
                p.bg,
                p.color
              )}
            >
              <Flag className="h-2.5 w-2.5" />
              {p.label}
            </span>
            {task.dueDate && (
              <span
                className={cn(
                  'text-[10px] rounded px-1 py-0.5',
                  isOverdue ? 'bg-red-500/10 text-red-500' : 'bg-muted/50 text-muted-foreground'
                )}
              >
                {new Date(task.dueDate).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric'
                })}
              </span>
            )}
            {task.labels.map((l) => (
              <span
                key={l}
                className="text-[10px] rounded px-1 py-0.5 bg-primary/10 text-primary/80"
              >
                {l}
              </span>
            ))}
          </div>
        </div>
      )}

      {onDelete && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onDelete(task.id)
          }}
          className="absolute right-1.5 top-1.5 opacity-0 group-hover:opacity-60 hover:opacity-100! p-0.5 rounded text-muted-foreground hover:text-destructive transition-all"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  )
}

// ─── Add Task Inline ──────────────────────────────────────────────────────────

function AddTaskInline({
  columnId,
  projectId,
  onAdded
}: {
  columnId: string
  projectId: string
  onAdded: (task: Task) => void
}) {
  const [open, setOpen] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (open) textareaRef.current?.focus()
  }, [open])
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState('medium')

  const mutation = useMutation({
    mutationFn: () => tasksApi.createTask(projectId, { columnId, title, priority }),
    onSuccess: (task) => {
      onAdded(task)
      setTitle('')
      setOpen(false)
    }
  })

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-muted-foreground hover:bg-muted/40 hover:text-foreground transition-colors"
      >
        <Plus className="h-3.5 w-3.5" /> Add task
      </button>
    )
  }

  return (
    <div className="rounded-xl border border-primary/30 bg-card/80 p-2.5 space-y-2">
      <textarea
        ref={textareaRef}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && title.trim()) {
            e.preventDefault()
            mutation.mutate()
          }
          if (e.key === 'Escape') setOpen(false)
        }}
        placeholder="Task title…"
        rows={2}
        className="w-full resize-none bg-transparent text-sm focus:outline-none placeholder:text-muted-foreground"
      />
      <div className="flex items-center justify-between">
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="text-xs bg-transparent border border-border/40 rounded px-1.5 py-0.5 focus:outline-none text-muted-foreground"
        >
          {Object.entries(PRIORITY).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded px-2 py-0.5 text-xs text-muted-foreground hover:bg-muted/40 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!title.trim() || mutation.isPending}
            onClick={() => mutation.mutate()}
            className="rounded px-2 py-0.5 text-xs bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            Add
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Column colour palette ────────────────────────────────────────────────────

const COLUMN_COLORS = [
  '#94a3b8', // slate
  '#f59e0b', // amber
  '#22c55e', // green
  '#6366f1', // indigo
  '#ec4899', // pink
  '#ef4444', // red
  '#f97316', // orange
  '#14b8a6', // teal
  '#8b5cf6', // violet
  '#06b6d4' // cyan
]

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

  const [dropdownOpen, setDropdownOpen] = useState(false)
  const qc = useQueryClient()

  // Local edit form state — initialised from column props
  const [editName, setEditName] = useState(column.name)
  const [editColor, setEditColor] = useState(column.color ?? '#94a3b8')
  const [editIsCompleted, setEditIsCompleted] = useState(column.isCompleted)

  // Keep local state in sync when column prop changes (e.g. after refetch)
  useEffect(() => {
    setEditName(column.name)
    setEditColor(column.color ?? '#94a3b8')
    setEditIsCompleted(column.isCompleted)
  }, [column.name, column.color, column.isCompleted])

  const updateColumnMutation = useMutation({
    mutationFn: (input: { name?: string; color?: string; isCompleted?: boolean }) =>
      tasksApi.updateColumn(projectId, column.id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['project', projectId] })
  })

  const deleteColumnMutation = useMutation({
    mutationFn: () => tasksApi.deleteColumn(projectId, column.id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['project', projectId] })
  })

  const deleteTaskMutation = useMutation({
    mutationFn: (taskId: string) => tasksApi.deleteTask(projectId, taskId),
    onSuccess: (_, taskId) => {
      onTaskDeleted(column.id, taskId)
      qc.invalidateQueries({ queryKey: ['my-day'] })
      qc.invalidateQueries({ queryKey: ['my-day-suggestions'] })
      qc.invalidateQueries({ queryKey: ['eisenhower'] })
      qc.invalidateQueries({ queryKey: ['inbox-tasks'] })
    }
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

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'flex flex-col w-72 shrink-0 rounded-2xl border border-border/40 bg-muted/20 backdrop-blur-sm',
        isDragging && 'opacity-50'
      )}
    >
      {/* Column header */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-border/30">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing text-muted-foreground/40 hover:text-muted-foreground transition-colors"
        >
          <GripVertical className="h-4 w-4" />
        </button>

        <div
          className="h-2 w-2 rounded-full shrink-0"
          style={{ background: column.color ?? '#94a3b8' }}
        />
        <span className="flex-1 text-sm font-semibold truncate">{column.name}</span>

        {/* Completed badge */}
        {column.isCompleted && (
          <span
            className="inline-flex items-center gap-0.5 text-[10px] font-medium rounded-full px-1.5 py-0.5 bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
            title="Tasks in this column are treated as completed"
          >
            <Lock className="h-2.5 w-2.5" />
            Done
          </span>
        )}

        <span className="text-xs text-muted-foreground font-medium tabular-nums">
          {tasks.length}
        </span>

        {/* ⋯ Menu */}
        <DropdownMenu open={dropdownOpen} onOpenChange={setDropdownOpen}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="p-0.5 rounded text-muted-foreground/50 hover:text-muted-foreground hover:bg-muted/40 transition-colors"
            >
              <MoreHorizontal className="h-3.5 w-3.5" />
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-44">
            {/* Edit column → submenu */}
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <Pencil className="h-3.5 w-3.5" />
                Edit column
              </DropdownMenuSubTrigger>
              <DropdownMenuPortal>
                <DropdownMenuSubContent
                  className="w-64 p-3 space-y-3"
                  onInteractOutside={(e) => e.preventDefault()}
                  onPointerDownOutside={(e) => e.preventDefault()}
                >
                  {/* Name */}
                  <div className="space-y-1">
                    <label
                      htmlFor="col-name"
                      className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide"
                    >
                      Label
                    </label>
                    <input
                      id="col-name"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveEdit()
                        if (e.key === 'Escape') setDropdownOpen(false)
                      }}
                      placeholder="Column name"
                      className="w-full bg-muted/30 border border-border/40 rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:border-primary/50 transition-colors"
                    />
                  </div>

                  {/* Color swatches */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="color"
                      className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide"
                    >
                      Color
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {COLUMN_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setEditColor(c)}
                          className={cn(
                            'h-5 w-5 rounded-full border-2 transition-transform hover:scale-110',
                            editColor === c ? 'border-foreground scale-110' : 'border-transparent'
                          )}
                          style={{ background: c }}
                          title={c}
                        />
                      ))}
                    </div>
                    {/* Custom hex */}
                    <div className="flex items-center gap-1.5">
                      <input
                        id="color"
                        type="color"
                        value={editColor}
                        onChange={(e) => setEditColor(e.target.value)}
                        className="h-5 w-5 rounded cursor-pointer border border-border/40 bg-transparent p-0"
                      />
                      <input
                        id="hex-color"
                        value={editColor}
                        onChange={(e) => setEditColor(e.target.value)}
                        className="flex-1 bg-muted/30 border border-border/40 rounded px-2 py-0.5 text-xs font-mono focus:outline-none focus:border-primary/50 transition-colors"
                        placeholder="#000000"
                        maxLength={7}
                      />
                    </div>
                  </div>

                  {/* isCompleted toggle */}
                  <div className="flex items-center justify-between rounded-lg bg-muted/30 border border-border/30 px-2.5 py-2">
                    <div className="space-y-0.5">
                      <p className="text-xs font-medium">Mark as Completed</p>
                      <p className="text-[10px] text-muted-foreground leading-tight">
                        Tasks here count as done
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={editIsCompleted}
                      onClick={() => setEditIsCompleted((v) => !v)}
                      className={cn(
                        'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors',
                        editIsCompleted ? 'bg-emerald-500' : 'bg-muted-foreground/30'
                      )}
                    >
                      <span
                        className={cn(
                          'pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg transition-transform',
                          editIsCompleted ? 'translate-x-4' : 'translate-x-0'
                        )}
                      />
                    </button>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDropdownOpen(false)}
                      className="flex-1 text-xs rounded-lg px-2 py-1.5 border border-border/40 text-muted-foreground hover:bg-muted/40 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={updateColumnMutation.isPending}
                      onClick={saveEdit}
                      className="flex-1 text-xs rounded-lg px-2 py-1.5 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
                    >
                      {updateColumnMutation.isPending ? 'Saving…' : 'Save'}
                    </button>
                  </div>
                </DropdownMenuSubContent>
              </DropdownMenuPortal>
            </DropdownMenuSub>

            <DropdownMenuSeparator />

            {column.isCompleted ? (
              <DropdownMenuItem disabled>
                <Lock className="h-3.5 w-3.5" />
                Cannot delete
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => deleteColumnMutation.mutate()}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete column
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Tasks */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2 min-h-15">
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              projectId={projectId}
              onDelete={(id) => deleteTaskMutation.mutate(id)}
              onOpen={() => onOpenTask(task.id)}
            />
          ))}
        </SortableContext>
      </div>

      {/* Add task */}
      <div className="p-2 border-t border-border/30">
        <AddTaskInline
          columnId={column.id}
          projectId={projectId}
          onAdded={(task) => onTaskAdded(column.id, task)}
        />
      </div>
    </div>
  )
}

// ─── Add Column Button ────────────────────────────────────────────────────────

export function AddColumn({
  projectId,
  onAdded
}: {
  projectId: string
  onAdded: (col: Column) => void
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  const mutation = useMutation({
    mutationFn: () => tasksApi.createColumn(projectId, { name }),
    onSuccess: (col) => {
      onAdded(col)
      setName('')
      setOpen(false)
    }
  })

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-10 w-72 shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-dashed border-border/50 text-xs text-muted-foreground hover:border-border hover:text-foreground hover:bg-muted/20 transition-all"
      >
        <Plus className="h-3.5 w-3.5" /> Add column
      </button>
    )
  }

  return (
    <div className="w-72 shrink-0 rounded-2xl border border-primary/30 bg-muted/20 p-3 space-y-2">
      <input
        ref={inputRef}
        placeholder="Column name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && name.trim()) mutation.mutate()
          if (e.key === 'Escape') setOpen(false)
        }}
        className="w-full bg-transparent text-sm focus:outline-none placeholder:text-muted-foreground border border-border/40 rounded-lg px-2 py-1.5"
      />
      <div className="flex justify-end gap-1.5">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded hover:bg-muted/40 transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={!name.trim() || mutation.isPending}
          onClick={() => mutation.mutate()}
          className="text-xs bg-primary text-primary-foreground px-3 py-1 rounded hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          Add
        </button>
      </div>
    </div>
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

// ─── Kanban Board (main) ──────────────────────────────────────────────────────

export function KanbanBoard({
  project,
  registerColumnAdded
}: {
  project: Project
  registerColumnAdded?: (fn: (col: Column) => void) => void
}) {
  const qc = useQueryClient()
  const [columns, setColumns] = useState<Column[]>(
    [...project.columns].sort((a, b) => a.position - b.position)
  )
  const [boardState, setBoardState] = useState<BoardState>(() => buildBoardState(project.columns))
  const [openTaskId, setOpenTaskId] = useState<string | null>(null)

  const [activeId, setActiveId] = useState<string | null>(null)
  const [activeType, setActiveType] = useState<'task' | 'column' | null>(null)
  const [activeTask, setActiveTask] = useState<Task | null>(null)
  const dragSourceColRef = useRef<string | null>(null)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project', project.id] })
    }
  })

  const reorderColumnsMutation = useMutation({
    mutationFn: (columnIds: string[]) => tasksApi.reorderColumns(project.id, columnIds)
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

  const onDragStart = useCallback(({ active }: DragStartEvent) => {
    const data = active.data.current
    setActiveId(active.id as string)
    if (data?.type === 'column') {
      setActiveType('column')
      dragSourceColRef.current = null
    } else if (data?.type === 'task') {
      setActiveType('task')
      setActiveTask(data.task as Task)
      dragSourceColRef.current = (data.task as Task).columnId
    }
  }, [])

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

      // Move task from activeCol to overCol at end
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

  const onDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      setActiveId(null)
      setActiveType(null)
      setActiveTask(null)

      if (!over) return

      if (activeType === 'column') {
        const oldIdx = columns.findIndex((c) => c.id === active.id)
        const newIdx = columns.findIndex((c) => c.id === over.id)
        if (oldIdx !== newIdx && oldIdx !== -1 && newIdx !== -1) {
          const reordered = arrayMove(columns, oldIdx, newIdx)
          setColumns(reordered)
          reorderColumnsMutation.mutate(reordered.map((c) => c.id))
        }
        return
      }

      if (activeType === 'task') {
        const sourceColId = dragSourceColRef.current
        const overData = over.data.current

        let targetColId: string | undefined
        if (overData?.type === 'column') {
          targetColId = over.id as string
        } else if (overData?.type === 'task') {
          targetColId = (overData.task as Task)?.columnId
        }

        dragSourceColRef.current = null

        if (!targetColId || !sourceColId) return

        const isCrossColumn = sourceColId !== targetColId

        if (isCrossColumn) {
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
    [activeType, columns, boardState, findColumnOfTask, moveTaskMutation, reorderColumnsMutation]
  )

  const handleTaskAdded = useCallback(
    (colId: string, task: Task) => {
      setBoardState((prev) => ({ ...prev, [colId]: [...(prev[colId] ?? []), task] }))
      // Also refresh for accurate positions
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

  // Expose handleColumnAdded to the parent (e.g. header Add Column button)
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
      >
        <div className="flex gap-4 overflow-x-auto h-full pb-4 px-6 pt-2">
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
            <div className="w-72 rounded-2xl border border-border/60 bg-muted/40 opacity-90 h-16 flex items-center px-4">
              <span className="text-sm font-semibold text-muted-foreground">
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
            // find which column the task was in
            const colId = Object.entries(boardState).find(([, tasks]) =>
              tasks.some((t) => t.id === taskId)
            )?.[0]
            if (colId) handleTaskDeleted(colId, taskId)
          }}
          onUpdated={(updated) => {
            // update boardState to reflect changes (priority, description, notes, etc.)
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
              // If column changed, move task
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
