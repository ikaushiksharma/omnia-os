'use client'

import type { DashboardProject } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Skeleton } from '@repo/ui/components/skeleton'
import { ArrowRight, FolderKanban, LayoutDashboard } from 'lucide-react'
import Link from 'next/link'
import { CardError, CardHead, DashCard, EmptyState, Meter } from './shared'

export function ProjectsCard({
  projects,
  loading,
  error,
  onRetry
}: {
  projects: DashboardProject[]
  loading: boolean
  error: boolean
  onRetry: () => void
}) {
  const shown = projects.slice(0, 5)

  return (
    <DashCard className="min-h-[280px]">
      <CardHead
        title="Projects"
        description={
          loading
            ? 'Loading projects…'
            : error
              ? 'Projects unavailable'
              : `${projects.length} board${projects.length === 1 ? '' : 's'} · busiest first`
        }
        icon={FolderKanban}
        action={
          <Button variant="ghost" size="xs" asChild>
            <Link href="/productivity/projects">
              All <ArrowRight aria-hidden />
            </Link>
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-3 px-5 pb-5">
          {['a', 'b', 'c'].map((key) => (
            <Skeleton key={key} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      ) : error ? (
        <CardError onRetry={onRetry} />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={LayoutDashboard}
          message="No projects yet."
          action={
            <Button variant="outline" size="sm" asChild>
              <Link href="/productivity/projects">Create a project</Link>
            </Button>
          }
        />
      ) : (
        <ul className="flex-1 space-y-1 px-2 pb-4">
          {shown.map((project) => (
            <li key={project.id}>
              <Link
                href={`/productivity/projects/${project.id}`}
                className="block rounded-lg px-3 py-2.5 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="mb-2 flex items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-[3px]"
                    style={{ backgroundColor: project.color ?? 'var(--viz-1)' }}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1 truncate font-medium text-sm">
                    {project.name}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {project.completedCount}/{project.tasksCount}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Meter
                    value={project.completedCount}
                    max={project.tasksCount}
                    color="var(--viz-ord-3)"
                    className="h-1.5"
                    label={`${project.name} progress`}
                  />
                  <span className="w-9 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                    {project.progress}%
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DashCard>
  )
}
