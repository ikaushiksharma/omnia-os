'use client'

import type { TaskWithProject } from '@repo/api-client'
import type { DayKey } from '@repo/core'
import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import { pageGutter } from '@repo/ui/components/page-header'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@repo/ui/components/select'
import { EmptyState, ErrorState, LoadingRows } from '@repo/ui/components/state'
import { cn } from '@repo/ui/lib/utils'
import { CalendarDays, ListTodo, Search } from 'lucide-react'
import { useState } from 'react'
import { useListMotion } from '@/lib/hooks/use-list-motion'
import { useToday } from '@/lib/hooks/use-today'
import { PRIORITIES, priorityMeta } from './priority'
import { QuickAddBar } from './quick-add-bar'
import { TaskRow } from './task-row'
import { type DueGroup, groupByDue } from './task-views'
import { useOpenTasks } from './use-tasks'

const ANY = 'any'

function Group({
  group,
  today,
  filtering
}: {
  group: DueGroup
  today: DayKey
  filtering: boolean
}) {
  const list = useListMotion<HTMLUListElement>(group.tasks.length, filtering)
  return (
    <section className="space-y-2">
      <h2
        className={cn(
          'text-xs font-medium text-muted-foreground',
          group.label === 'Overdue' && 'text-destructive'
        )}
      >
        {group.label}
      </h2>
      <ul ref={list} className="flex flex-col gap-1.5">
        {group.tasks.map((task) => (
          // Rows off screen are skipped by the browser, which keeps long lists smooth.
          <li
            key={task.id}
            className="[contain-intrinsic-size:auto_58px] [content-visibility:auto]"
          >
            <TaskRow task={task} today={today} />
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Open tasks under search and filters: by due date for Upcoming, one list for All. */
export function AllTasksView({ upcoming = false }: { upcoming?: boolean }) {
  const today = useToday()
  const { data: tasks = [], isPending, isError, refetch } = useOpenTasks()
  const [search, setSearch] = useState('')
  const [projectId, setProjectId] = useState(ANY)
  const [priority, setPriority] = useState(ANY)

  const query = search.trim().toLowerCase()
  const filtering = !!query || projectId !== ANY || priority !== ANY
  const projects = new Map(tasks.filter((t) => t.projectId).map((t) => [t.projectId, t.project]))
  const matches = (t: TaskWithProject) =>
    (projectId === ANY || t.projectId === projectId) &&
    (priority === ANY || t.priority === priority) &&
    (!query || [t.title, ...t.labels].some((text) => text.toLowerCase().includes(query)))

  const shown = tasks.filter(matches)
  const groups: DueGroup[] =
    upcoming && today
      ? groupByDue(shown, today)
      : shown.length > 0
        ? [{ label: `${shown.length} open`, tasks: shown }]
        : []

  function clearFilters() {
    setSearch('')
    setProjectId(ANY)
    setPriority(ANY)
  }

  return (
    <div className={cn('space-y-5 pb-10', pageGutter)}>
      <QuickAddBar />
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            aria-label="Search tasks and labels"
            placeholder="Search tasks and labels"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={projectId} onValueChange={setProjectId}>
          <SelectTrigger aria-label="Project" className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>All projects</SelectItem>
            {[...projects].map(([id, project]) => (
              <SelectItem key={id} value={id}>
                {project.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={priority} onValueChange={setPriority}>
          <SelectTrigger aria-label="Priority" className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>Any priority</SelectItem>
            {PRIORITIES.map((p) => (
              <SelectItem key={p} value={p}>
                {priorityMeta(p).label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {filtering && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            Clear
          </Button>
        )}
      </div>

      {isError && tasks.length === 0 ? (
        <ErrorState
          title="Couldn't load your tasks"
          onRetry={() => refetch()}
          className="rounded-xl border"
        />
      ) : isPending || !today ? (
        <LoadingRows rows={6} label="Loading tasks" />
      ) : groups.length === 0 ? (
        <EmptyState
          icon={upcoming ? CalendarDays : ListTodo}
          title={
            filtering ? 'No tasks match' : upcoming ? 'Nothing with a due date' : 'No open tasks'
          }
          description={
            filtering
              ? 'Try another search or clear the filters.'
              : 'Add a task above to get going.'
          }
          className="rounded-xl border border-dashed"
        />
      ) : (
        groups.map((group) => (
          <Group
            // Upcoming keeps its groups by name. All has one group, whose name holds a count.
            key={upcoming ? group.label : 'all'}
            group={group}
            today={today}
            filtering={filtering}
          />
        ))
      )}
    </div>
  )
}
