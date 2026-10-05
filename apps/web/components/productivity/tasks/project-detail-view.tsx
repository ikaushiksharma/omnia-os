'use client'

import { ApiError, type Column, type Project, tasksApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import { Skeleton } from '@repo/ui/components/skeleton'
import { EmptyState, ErrorState } from '@repo/ui/components/state'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@repo/ui/components/tabs'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Check,
  Folder,
  FolderX,
  LayoutDashboard,
  List,
  Pencil,
  Plus,
  X
} from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { KanbanBoard } from '@/components/productivity/tasks/kanban-board'
import { TaskListView } from '@/components/productivity/tasks/task-list-view'

type View = 'kanban' | 'list'

const VIEWS: { id: View; label: string; Icon: React.ElementType }[] = [
  { id: 'kanban', label: 'Board', Icon: LayoutDashboard },
  { id: 'list', label: 'List', Icon: List }
]

function EditableTitle({ project }: { project: Project }) {
  const qc = useQueryClient()
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(project.name)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing) inputRef.current?.select()
  }, [editing])

  const mutation = useMutation({
    mutationFn: (name: string) => tasksApi.updateProject(project.id, { name }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project', project.id] })
      qc.invalidateQueries({ queryKey: ['projects'] })
      setEditing(false)
    },
    onError: () => toast.error("Couldn't rename the project")
  })

  function cancel() {
    setEditing(false)
    setValue(project.name)
  }

  function save() {
    const name = value.trim()
    if (!name || name === project.name) return cancel()
    mutation.mutate(name)
  }

  if (editing) {
    return (
      <form
        className="flex min-w-0 items-center gap-1"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <Input
          ref={inputRef}
          aria-label="Project name"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') cancel()
          }}
          className="h-8 w-56 max-w-full text-base font-semibold"
        />
        <Button
          type="submit"
          variant="ghost"
          size="icon-sm"
          aria-label="Save name"
          disabled={mutation.isPending}
        >
          <Check />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Cancel" onClick={cancel}>
          <X />
        </Button>
      </form>
    )
  }

  return (
    <div className="group flex min-w-0 items-center gap-1">
      <h1 className="truncate text-lg font-semibold tracking-tight">{project.name}</h1>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label="Rename project"
        onClick={() => setEditing(true)}
        className="text-muted-foreground opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
      >
        <Pencil />
      </Button>
    </div>
  )
}

function AddColumnInline({
  projectId,
  onAdded
}: {
  projectId: string
  onAdded: (col: Column) => void
}) {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')

  const mutation = useMutation({
    mutationFn: () => tasksApi.createColumn(projectId, { name: name.trim() }),
    onSuccess: (col) => {
      onAdded(col)
      qc.invalidateQueries({ queryKey: ['project', projectId] })
      setName('')
      setOpen(false)
    },
    onError: () => toast.error("Couldn't add the column")
  })

  function close() {
    setOpen(false)
    setName('')
  }

  if (!open) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Plus />
        Add column
      </Button>
    )
  }

  return (
    <form
      className="flex items-center gap-1"
      onSubmit={(e) => {
        e.preventDefault()
        if (name.trim() && !mutation.isPending) mutation.mutate()
      }}
    >
      <Input
        autoFocus
        aria-label="New column name"
        placeholder="Column name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') close()
        }}
        className="h-8 w-36"
      />
      <Button type="submit" size="sm" disabled={!name.trim() || mutation.isPending}>
        Add
      </Button>
      <Button type="button" variant="ghost" size="icon-sm" aria-label="Cancel" onClick={close}>
        <X />
      </Button>
    </form>
  )
}

function ProjectDetailInner({ project }: { project: Project }) {
  const qc = useQueryClient()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const view: View = searchParams.get('view') === 'list' ? 'list' : 'kanban'
  const columnAddedRef = useRef<((col: Column) => void) | null>(null)
  const taskCount = project.columns.reduce((n, c) => n + (c.tasks?.length ?? 0), 0)

  function setView(next: View) {
    const params = new URLSearchParams(searchParams.toString())
    if (next === 'kanban') params.delete('view')
    else params.set('view', next)
    const qs = params.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  function handleTaskDeleted(_taskId: string) {
    qc.invalidateQueries({ queryKey: ['project', project.id] })
  }

  return (
    <Tabs
      value={view}
      onValueChange={(v) => setView(v as View)}
      className="flex h-full min-h-0 flex-col gap-0"
    >
      <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Button asChild variant="ghost" size="icon-sm" className="text-muted-foreground">
            <Link href="/productivity/projects" aria-label="Back to projects">
              <ArrowLeft />
            </Link>
          </Button>
          <Folder className="size-4 shrink-0" style={{ color: project.color }} aria-hidden />
          <EditableTitle project={project} />
          <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
            {taskCount} task{taskCount !== 1 ? 's' : ''}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {view === 'kanban' && (
            <AddColumnInline
              projectId={project.id}
              onAdded={(col) => columnAddedRef.current?.(col)}
            />
          )}
          <TabsList aria-label="Project view" className="h-8">
            {VIEWS.map(({ id, label, Icon }) => (
              <TabsTrigger key={id} value={id} className="px-2.5 text-xs">
                <Icon aria-hidden />
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {project.description && (
          <p className="w-full truncate text-sm text-muted-foreground sm:pl-10">
            {project.description}
          </p>
        )}
      </header>

      <TabsContent value="kanban" className="min-h-0 flex-1">
        <KanbanBoard
          project={project}
          registerColumnAdded={(fn) => {
            columnAddedRef.current = fn
          }}
        />
      </TabsContent>
      <TabsContent value="list" className="min-h-0 flex-1">
        <TaskListView project={project} onTaskDeleted={handleTaskDeleted} />
      </TabsContent>
    </Tabs>
  )
}

function ProjectDetailSkeleton() {
  return (
    <div role="status" aria-label="Loading project" className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b px-4 py-3 sm:px-6 lg:px-8">
        <Skeleton className="size-8" />
        <Skeleton className="h-6 w-48" />
        <Skeleton className="ml-auto h-8 w-40" />
      </div>
      <div className="flex gap-4 overflow-hidden px-4 py-4 sm:px-6 lg:px-8">
        {Array.from({ length: 3 }, (_, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: static placeholder list
            key={i}
            className="w-72 shrink-0 space-y-2 rounded-xl border bg-surface-sunken p-3"
          >
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-20 w-full rounded-lg" />
            <Skeleton className="h-20 w-full rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function ProjectDetailView({ projectId }: { projectId: string }) {
  const {
    data: project,
    isLoading,
    error,
    refetch
  } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => tasksApi.getProject(projectId),
    staleTime: 30_000
  })

  if (isLoading) return <ProjectDetailSkeleton />

  if (error && !(error instanceof ApiError && error.statusCode === 404)) {
    return (
      <div className="flex h-full items-center justify-center p-4">
        <ErrorState title="Couldn't load this project" onRetry={() => refetch()} />
      </div>
    )
  }

  if (!project) {
    return (
      <div className="flex h-full items-center justify-center p-4">
        <EmptyState
          icon={FolderX}
          title="Project not found"
          description="It may have been deleted, or the link is wrong."
          action={
            <Button asChild variant="outline" size="sm">
              <Link href="/productivity/projects">
                <ArrowLeft />
                Back to projects
              </Link>
            </Button>
          }
        />
      </div>
    )
  }

  return <ProjectDetailInner project={project} />
}
