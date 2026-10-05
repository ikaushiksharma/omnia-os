'use client'

import { cn } from '@repo/ui/lib/utils'
import { AlertTriangle, Check, CloudOff, Loader2, PenLine } from 'lucide-react'
import type { SaveStatus } from './hooks/use-note-autosave'

const META: Record<
  SaveStatus,
  { label: string; icon: React.ElementType | null; className: string }
> = {
  idle: { label: 'Saved', icon: Check, className: 'text-muted-foreground' },
  dirty: { label: 'Unsaved', icon: PenLine, className: 'text-muted-foreground' },
  saving: { label: 'Saving…', icon: Loader2, className: 'text-muted-foreground' },
  saved: { label: 'Saved', icon: Check, className: 'text-muted-foreground' },
  offline: {
    label: 'Offline, kept on this device',
    icon: CloudOff,
    className: 'text-warning'
  },
  conflict: { label: 'Conflict', icon: AlertTriangle, className: 'text-destructive' },
  error: { label: 'Not saved', icon: AlertTriangle, className: 'text-destructive' }
}

/**
 * Save state in words and an icon (never colour alone), announced politely. "Saved" only ever
 * appears after the server has acknowledged the write.
 */
export function SaveStatusPill({
  status,
  lastSavedAt,
  error,
  onRetry
}: {
  status: SaveStatus
  lastSavedAt: number | null
  error: string | null
  onRetry: () => void
}) {
  const meta = META[status]
  const Icon = meta.icon
  const title =
    status === 'error' && error
      ? error
      : lastSavedAt
        ? `Last saved ${new Date(lastSavedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', second: '2-digit' })}`
        : undefined
  const content = (
    <>
      {Icon && (
        <Icon
          className={cn(
            'size-3.5',
            status === 'saving' && 'animate-spin motion-reduce:animate-none'
          )}
          aria-hidden
        />
      )}
      <span className="max-w-[16rem] truncate">{meta.label}</span>
    </>
  )
  return (
    <span
      role="status"
      aria-live="polite"
      className={cn('inline-flex items-center gap-1 text-xs', meta.className)}
      title={title}
    >
      {status === 'error' ? (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1 rounded-sm underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          {content} · Retry
        </button>
      ) : (
        content
      )}
    </span>
  )
}
