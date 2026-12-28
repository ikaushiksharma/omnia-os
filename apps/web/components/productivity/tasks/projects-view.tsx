'use client'

import { type ProjectSummary, tasksApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@repo/ui/components/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@repo/ui/components/dropdown-menu'
import { Input } from '@repo/ui/components/input'
import { Label } from '@repo/ui/components/label'
import { PageHeader, pageGutter } from '@repo/ui/components/page-header'
import { Skeleton } from '@repo/ui/components/skeleton'
import { EmptyState, ErrorState } from '@repo/ui/components/state'
import { cn } from '@repo/ui/lib/utils'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckSquare, Folder, MoreHorizontal, Plus, Trash2 } from 'lucide-react'
import Link from 'next/link'
import React, { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from './confirm-dialog'

const PRESET_COLORS = [
  { value: '#6366f1', name: 'Indigo' },
  { value: '#ec4899', name: 'Pink' },
  { value: '#f59e0b', name: 'Amber' },
  { value: '#10b981', name: 'Emerald' },
  { value: '#3b82f6', name: 'Blue' },
  { value: '#8b5cf6', name: 'Violet' },
  { value: '#ef4444', name: 'Red' },
  { value: '#06b6d4', name: 'Cyan' }
]

function NewProjectDialog({
  open,
  onOpenChange
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const qc = useQueryClient()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [color, setColor] = useState(PRESET_COLORS[0]?.value ?? '#6366f1')
  const [error, setError] = useState('')

  function reset() {
    setName('')
    setDescription('')
    setColor(PRESET_COLORS[0]?.value ?? '#6366f1')
    setError('')
  }

  const mutation = useMutation({
    mutationFn: () =>
      tasksApi.createProject({
        name: name.trim(),
        description: description.trim() || undefined,
        color
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] })
      onOpenChange(false)
      reset()
    },
    onError: (e: Error) => setError(e.message || "Couldn't create the project")
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        if (!next) reset()
      }}
    >
      <DialogContent>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (name.trim() && !mutation.isPending) mutation.mutate()
          }}
        >
          <DialogHeader>
            <DialogTitle>New project</DialogTitle>
            <DialogDescription>A board for longer-running work.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-2">
            <Label htmlFor="project-name">Name</Label>
            <Input
              id="project-name"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Website relaunch"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="project-description">Description (optional)</Label>
            <Input
              id="project-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">Colour</legend>
            <div className="flex flex-wrap gap-2">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  aria-label={c.name}
                  aria-pressed={color === c.value}
                  onClick={() => setColor(c.value)}
                  className={cn(
                    'size-7 rounded-full outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                    color === c.value &&
                      'ring-2 ring-foreground ring-offset-2 ring-offset-background'
                  )}
                  style={{ background: c.value }}
                />
              ))}
            </div>
          </fieldset>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!name.trim() || mutation.isPending}>
              {mutation.isPending ? 'Creating…' : 'Create project'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

const ProjectCard = React.memo(function ProjectCard({ project }: { project: ProjectSummary }) {
  const qc = useQueryClient()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const deleteMutation = useMutation({
    mutationFn: () => tasksApi.deleteProject(project.id),
    onSuccess: () => {
      toast.success(`Deleted "${project.name}"`)
      qc.invalidateQueries({ queryKey: ['projects'] })
    },
    onError: () => toast.error("Couldn't delete the project")
  })
  const taskCount = project._count.tasks

  return (
    <div className="group relative flex flex-col rounded-2xl border bg-card shadow-card transition-[border-color,box-shadow,transform] duration-200 ease-[var(--ease-ui-out)] hover:border-input hover:shadow-md focus-within:border-input motion-safe:hover:-translate-y-0.5">
      <div className="flex items-start gap-3 p-4">
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-xl"
          style={{ backgroundColor: `color-mix(in srgb, ${project.color} 16%, transparent)` }}
          aria-hidden
        >
          <Folder className="size-5" style={{ color: project.color }} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold">
            <Link
              href={`/productivity/projects/${project.id}`}
              prefetch
              className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              {project.name}
            </Link>
          </h2>
          {project.description ? (
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{project.description}</p>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">No description</p>
          )}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Actions for ${project.name}`}
              className="relative z-10 -mt-1 -mr-1 text-muted-foreground opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100"
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirmOpen(true)}>
              <Trash2 />
              Delete project
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 border-t px-4 py-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1 tabular-nums">
          <CheckSquare className="size-3.5" aria-hidden />
          {taskCount} task{taskCount !== 1 ? 's' : ''}
        </span>
        {project.columns.length > 0 && (
          <span className="flex min-w-0 flex-wrap items-center gap-1.5">
            {project.columns.map((col) => (
              <span
                key={col.id}
                className="inline-flex items-center gap-1 rounded-md border bg-surface-sunken px-1.5 py-0.5"
              >
                <span
                  className="size-1.5 rounded-full"
                  style={{ background: col.color ?? 'var(--muted-foreground)' }}
                  aria-hidden
                />
                {col.name}
              </span>
            ))}
          </span>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete "${project.name}"?`}
        description={`This deletes the project and its ${taskCount} task${taskCount !== 1 ? 's' : ''}. This can't be undone.`}
        confirmLabel="Delete project"
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  )
})

function ProjectCardSkeleton() {
  return (
    <div className="flex flex-col rounded-2xl border bg-card shadow-card">
      <div className="flex items-start gap-3 p-4">
        <Skeleton className="size-8 rounded-lg" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3.5 w-4/5" />
        </div>
      </div>
      <div className="flex gap-2 border-t px-4 py-3">
        <Skeleton className="h-5 w-14" />
        <Skeleton className="h-5 w-16" />
        <Skeleton className="h-5 w-12" />
      </div>
    </div>
  )
}

export function ProjectsView() {
  const [showNew, setShowNew] = useState(false)

  const {
    data: projects,
    isLoading,
    isError,
    refetch
  } = useQuery({
    queryKey: ['projects'],
    queryFn: () => tasksApi.listProjects(),
    staleTime: 60_000
  })

  const newButton = (
    <Button onClick={() => setShowNew(true)}>
      <Plus />
      New project
    </Button>
  )

  return (
    <div className="min-h-full">
      <PageHeader
        title="Projects"
        description="Boards for longer-running work, in kanban or list view."
        actions={projects?.length ? newButton : undefined}
      />

      <div className={cn(pageGutter, 'pb-10')}>
        {isLoading ? (
          <div
            role="status"
            aria-label="Loading projects"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {Array.from({ length: 6 }, (_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: static placeholder list
              <ProjectCardSkeleton key={i} />
            ))}
          </div>
        ) : isError ? (
          <ErrorState
            title="Couldn't load your projects"
            onRetry={() => refetch()}
            className="rounded-xl border bg-card"
          />
        ) : !projects?.length ? (
          <EmptyState
            icon={Folder}
            title="No projects yet"
            description="Create a project to plan work on a board."
            action={newButton}
            className="rounded-xl border bg-card"
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        )}
      </div>

      <NewProjectDialog open={showNew} onOpenChange={setShowNew} />
    </div>
  )
}
