'use client'

import { type Task, tasksApi } from '@repo/api-client'
import { Input } from '@repo/ui/components/input'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from '@repo/ui/components/sheet'
import { EmptyState, ErrorState, LoadingRows } from '@repo/ui/components/state'
import { cn } from '@repo/ui/lib/utils'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Circle, Inbox, Search } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'

function BacklogList() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [committedIds, setCommittedIds] = useState<Set<string>>(new Set())
  const [pendingId, setPendingId] = useState<string | null>(null)

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: tasksApi.listProjects
  })

  const { data: myDayTasks = [] } = useQuery({
    queryKey: ['my-day'],
    queryFn: tasksApi.getMyDay
  })

  const {
    data: allTasks = [],
    isLoading,
    isError,
    refetch
  } = useQuery({
    queryKey: ['backlog-tasks'],
    queryFn: tasksApi.getBacklogTasks
  })

  const commit = useMutation({
    mutationFn: (task: Task) =>
      tasksApi.updateTask(task.projectId, task.id, {
        myDayDate: new Date().toISOString()
      }),
    onMutate: (task) => setPendingId(task.id),
    onSuccess: (_, task) => {
      setCommittedIds((s) => new Set([...s, task.id]))
      qc.invalidateQueries({ queryKey: ['my-day'] })
      qc.invalidateQueries({ queryKey: ['my-day-suggestions'] })
      qc.invalidateQueries({ queryKey: ['eisenhower'] })
    },
    onError: () => toast.error("Couldn't add the task to My Day. Try again."),
    onSettled: () => setPendingId(null)
  })

  const myDayIds = new Set(myDayTasks.map((t) => t.id))
  const query = search.trim().toLowerCase()
  // Tasks committed in this session stay visible (checked) until the sheet closes.
  const filtered = allTasks.filter(
    (t) => (committedIds.has(t.id) || !myDayIds.has(t.id)) && t.title.toLowerCase().includes(query)
  )
  const projectMap = new Map(projects.map((p) => [p.id, p]))

  return (
    <>
      <div className="border-b px-4 pb-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            aria-label="Search backlog"
            placeholder="Search tasks"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            data-autofocus
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-2">
        {isLoading ? (
          <LoadingRows rows={5} className="px-4" />
        ) : isError ? (
          <ErrorState compact onRetry={() => refetch()} />
        ) : filtered.length === 0 ? (
          <EmptyState
            compact
            icon={Inbox}
            title={query ? 'No matching tasks' : 'Your backlog is clear'}
            description={
              query ? 'Try a different search.' : 'Every open project task is already in My Day.'
            }
          />
        ) : (
          <ul className="flex flex-col">
            {filtered.map((task) => {
              const project = projectMap.get(task.projectId)
              const isAdded = committedIds.has(task.id)
              return (
                <li key={task.id}>
                  <button
                    type="button"
                    onClick={() => commit.mutate(task)}
                    disabled={isAdded || pendingId === task.id}
                    aria-label={isAdded ? `${task.title}, added` : `Add ${task.title} to My Day`}
                    className={cn(
                      'flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none',
                      isAdded && 'text-muted-foreground'
                    )}
                  >
                    {isAdded ? (
                      <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden />
                    ) : (
                      <Circle className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">{task.title}</p>
                      {project && (
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <span
                            className="size-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: project.color }}
                            aria-hidden
                          />
                          <span className="truncate text-xs text-muted-foreground">
                            {project.name}
                          </span>
                        </div>
                      )}
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </>
  )
}

export function AddFromBacklogSheet({
  open,
  onOpenChange
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const contentRef = useRef<HTMLDivElement>(null)
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        ref={contentRef}
        className="w-full gap-0 sm:max-w-sm"
        onOpenAutoFocus={(e) => {
          // Focus the search field once on open instead of the close button.
          const input = contentRef.current?.querySelector<HTMLInputElement>('[data-autofocus]')
          if (input) {
            e.preventDefault()
            input.focus()
          }
        }}
      >
        <SheetHeader className="pr-12">
          <SheetTitle>Add to My Day</SheetTitle>
          <SheetDescription>Pick open tasks from your projects.</SheetDescription>
        </SheetHeader>
        <BacklogList />
      </SheetContent>
    </Sheet>
  )
}
