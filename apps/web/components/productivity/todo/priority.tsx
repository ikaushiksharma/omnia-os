import { cn } from '@repo/ui/lib/utils'
import { Flag } from 'lucide-react'
import { PRIORITY_RAMP } from '@/components/dashboard/shared'

export const PRIORITY_ORDER = ['urgent', 'high', 'medium', 'low'] as const

export function priorityColor(priority: string | null | undefined) {
  return (priority && PRIORITY_RAMP[priority]?.color) || 'var(--muted-foreground)'
}

export function priorityLabel(priority: string) {
  return PRIORITY_RAMP[priority]?.label ?? priority
}

/** Flag icon in the priority ramp colour plus the word, so colour is never the only signal. */
export function PriorityBadge({ priority, className }: { priority: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-xs font-medium text-muted-foreground',
        className
      )}
    >
      <Flag className="size-3 shrink-0" style={{ color: priorityColor(priority) }} aria-hidden />
      {priorityLabel(priority)}
    </span>
  )
}
