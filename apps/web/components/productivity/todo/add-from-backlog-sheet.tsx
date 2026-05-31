'use client'

import { type Task, tasksApi } from '@repo/api-client'
import { cn } from '@repo/ui/lib/utils'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Search, Sun, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

export function AddFromBacklogSheet({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [committedIds, setCommittedIds] = useState<Set<string>>(new Set())
  const inputRef = useRef<HTMLInputElement | null>(null)

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: tasksApi.listProjects
  })

  const { data: myDayTasks = [] } = useQuery({
    queryKey: ['my-day'],
    queryFn: tasksApi.getMyDay
  })

  const myDayIds = new Set(myDayTasks.map((t) => t.id))

  // Fetch all projects with full task data
  const projectQueries = projects.map((p) => p.id)
  const { data: allTasks = [] } = useQuery({
    queryKey: ['backlog-tasks', projectQueries],
    queryFn: async () => {
      const results = await Promise.all(projects.map((p) => tasksApi.getProject(p.id)))
      return results.flatMap((proj) =>
        proj.columns.flatMap((col) => (col.tasks ?? []).filter((t) => !t.completedAt))
      )
    },
    enabled: projects.length > 0
  })

  const commit = useMutation({
    mutationFn: (task: Task) =>
      tasksApi.updateTask(task.projectId, task.id, {
        myDayDate: new Date().toISOString()
      }),
    onSuccess: (_, task) => {
      setCommittedIds((s) => new Set([...s, task.id]))
      qc.invalidateQueries({ queryKey: ['my-day'] })
      qc.invalidateQueries({ queryKey: ['my-day-suggestions'] })
      qc.invalidateQueries({ queryKey: ['eisenhower'] })
    }
  })

  const filtered = allTasks.filter(
    (t) =>
      !myDayIds.has(t.id) &&
      !committedIds.has(t.id) &&
      t.title.toLowerCase().includes(search.toLowerCase())
  )

  const projectMap = new Map(projects.map((p) => [p.id, p]))

  useEffect(() => {
    if (filtered.length > 0) {
      inputRef.current?.focus()
    }
  }, [filtered])

  return (
    <>
      {/* Backdrop */}
      <div
        role="none"
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Sheet */}
      <div className="fixed right-0 top-0 z-50 h-full w-full max-w-sm border-l border-border/50 bg-background shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-border/40">
          <div className="flex items-center gap-2">
            <Sun className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-semibold">Add to My Day</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 hover:bg-muted transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search */}
        <div className="px-4 py-3 border-b border-border/40">
          <div className="flex items-center gap-2 rounded-lg border border-border/50 bg-muted/30 px-3 py-2">
            <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <input
              ref={inputRef}
              placeholder="Search tasks…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 bg-transparent text-sm focus:outline-none placeholder:text-muted-foreground/60"
            />
          </div>
        </div>

        {/* Task list */}
        <div className="flex-1 overflow-y-auto py-2">
          {filtered.length === 0 ? (
            <p className="text-center text-xs text-muted-foreground py-8">
              {search ? 'No tasks match your search' : 'All tasks are already in My Day'}
            </p>
          ) : (
            <div className="flex flex-col">
              {filtered.map((task) => {
                const project = projectMap.get(task.projectId)
                const isAdded = committedIds.has(task.id)
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => commit.mutate(task)}
                    disabled={isAdded || commit.isPending}
                    className={cn(
                      'flex items-center gap-3 px-4 py-3 text-left hover:bg-muted/40 transition-colors',
                      isAdded && 'opacity-50'
                    )}
                  >
                    <CheckCircle2
                      className={cn(
                        'h-4 w-4 shrink-0 transition-colors',
                        isAdded ? 'text-green-500' : 'text-muted-foreground/40'
                      )}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">{task.title}</p>
                      {project && (
                        <div className="flex items-center gap-1 mt-0.5">
                          <div
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: project.color }}
                          />
                          <span className="text-[11px] text-muted-foreground">{project.name}</span>
                        </div>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
