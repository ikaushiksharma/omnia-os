import type { Task } from '@repo/api-client'
import { cn } from '@repo/ui/lib/utils'
import { Flag } from 'lucide-react'
import { PRIORITY_RAMP } from '@/components/dashboard/shared'

/** Highest first, the order pickers and sorts use. */
export const PRIORITIES: Task['priority'][] = ['urgent', 'high', 'medium', 'low']

export function priorityMeta(priority: string) {
  return (
    PRIORITY_RAMP[priority] ??
    PRIORITY_RAMP.medium ?? { label: 'Medium', color: 'var(--viz-ord-2)', step: 2 }
  )
}

/** Flag in the priority ramp colour plus the word, so colour is never the only signal. */
export function PriorityBadge({ priority, className }: { priority: string; className?: string }) {
  const { label, color } = priorityMeta(priority)
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground',
        className
      )}
    >
      <Flag className="size-3 shrink-0" style={{ color }} aria-hidden />
      {label}
    </span>
  )
}
