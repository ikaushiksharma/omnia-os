'use client'

import { cn } from '@repo/ui/lib/utils'
import { Check } from 'lucide-react'
import type React from 'react'

/**
 * A list row that is a real checkbox: a visually hidden input inside a label,
 * so screen readers announce the checked state and Space toggles it.
 */
export function ListCheckboxRow({
  checked,
  onCheckedChange,
  name,
  children
}: {
  checked: boolean
  onCheckedChange: (next: boolean) => void
  name: string
  /** Trailing content such as counts or change hints. */
  children?: React.ReactNode
}) {
  return (
    <label
      className={cn(
        'flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50',
        checked ? 'border-foreground/40 bg-muted' : 'hover:bg-muted'
      )}
    >
      <input
        type="checkbox"
        className="sr-only"
        checked={checked}
        onChange={(e) => onCheckedChange(e.target.checked)}
      />
      <span
        aria-hidden
        className={cn(
          'flex size-4 shrink-0 items-center justify-center rounded border',
          checked
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-muted-foreground/60'
        )}
      >
        {checked && <Check className="size-3" strokeWidth={3} />}
      </span>
      <span className="flex-1 truncate text-sm font-medium">{name}</span>
      {children}
    </label>
  )
}
