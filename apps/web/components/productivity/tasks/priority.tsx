import type { Task } from '@repo/api-client'
import { cn } from '@repo/ui/lib/utils'
import { Flag } from 'lucide-react'
import { PRIORITY_RAMP } from '@/components/dashboard/shared'

export type Priority = Task['priority']

/** Highest first, the order pickers and sorts use. */
export const PRIORITIES: Priority[] = ['urgent', 'high', 'medium', 'low']

export function priorityMeta(priority: string) {
  return (
    PRIORITY_RAMP[priority] ??
    PRIORITY_RAMP.medium ?? { label: 'Medium', color: 'var(--viz-ord-2)', step: 2 }
  )
}

/** One priority look everywhere: a flag on the ordinal ramp beside the word. */
export function PriorityBadge({ priority, className }: { priority: string; className?: string }) {
  const meta = priorityMeta(priority)
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-md border bg-card px-1.5 py-0.5 text-xs font-medium text-muted-foreground',
        className
      )}
    >
      <Flag className="size-3" style={{ color: meta.color }} aria-hidden />
      {meta.label}
    </span>
  )
}
