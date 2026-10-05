import { Button } from '@repo/ui/components/button'
import { Skeleton } from '@repo/ui/components/skeleton'
import { cn } from '@repo/ui/lib/utils'
import { AlertCircle, RotateCw } from 'lucide-react'
import type * as React from 'react'

/**
 * Shared empty / error / loading states. Use these instead of ad-hoc copy so every page
 * fails, loads and starts empty the same way.
 */

function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  compact = false
}: {
  icon?: React.ElementType
  title: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
  className?: string
  /** Tighter variant for cards and side panels. */
  compact?: boolean
}) {
  return (
    <div
      data-slot="empty-state"
      className={cn(
        'flex flex-col items-center justify-center text-center',
        compact ? 'gap-2 px-4 py-6' : 'gap-3 px-6 py-14',
        className
      )}
    >
      {Icon && (
        <div
          className={cn(
            'flex items-center justify-center rounded-xl border bg-surface-sunken text-muted-foreground',
            compact ? 'size-9' : 'size-11'
          )}
        >
          <Icon className={compact ? 'size-4' : 'size-5'} aria-hidden />
        </div>
      )}
      <div className="space-y-1">
        <p className={cn('font-medium text-foreground', compact ? 'text-sm' : 'text-base')}>
          {title}
        </p>
        {description && (
          <p className="mx-auto max-w-[42ch] text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  )
}

function ErrorState({
  title = "Couldn't load this",
  description = 'Check your connection and try again.',
  onRetry,
  className,
  compact = false
}: {
  title?: React.ReactNode
  description?: React.ReactNode
  onRetry?: () => void
  className?: string
  compact?: boolean
}) {
  return (
    <div
      role="alert"
      data-slot="error-state"
      className={cn(
        'flex flex-col items-center justify-center gap-2 text-center',
        compact ? 'px-4 py-6' : 'px-6 py-14',
        className
      )}
    >
      <AlertCircle className="size-5 text-destructive" aria-hidden />
      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">{title}</p>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-1">
          <RotateCw />
          Try again
        </Button>
      )}
    </div>
  )
}

/** Skeleton rows for list-shaped content. */
function LoadingRows({
  rows = 4,
  className,
  rowClassName,
  label = 'Loading'
}: {
  rows?: number
  className?: string
  rowClassName?: string
  label?: string
}) {
  return (
    <div role="status" aria-label={label} className={cn('flex flex-col gap-2', className)}>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton
          // biome-ignore lint/suspicious/noArrayIndexKey: static placeholder list
          key={i}
          className={cn('h-11 w-full rounded-lg', rowClassName)}
          style={{ opacity: 1 - i * (0.6 / rows) }}
        />
      ))}
    </div>
  )
}

export { EmptyState, ErrorState, LoadingRows }
