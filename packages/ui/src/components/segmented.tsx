'use client'

import { ActivePill } from '@repo/ui/components/active-pill'
import { cn } from '@repo/ui/lib/utils'
import type { ReactNode } from 'react'

/** A few visible choices, one of them on, with a highlight that slides between them. */
export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
  className
}: {
  label: string
  options: readonly { value: T; label: ReactNode }[]
  /** Null while the choice isn't known yet. */
  value: T | null
  onChange: (value: T) => void
  className?: string
}) {
  return (
    <fieldset
      className={cn(
        'relative isolate flex h-8 min-w-0 items-stretch rounded-lg bg-muted p-0.5 text-xs font-medium',
        className
      )}
    >
      <legend className="sr-only">{label}</legend>
      <ActivePill active="[aria-pressed=true]" className="rounded-md bg-card shadow-xs" />
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            data-pill-target
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'relative z-10 flex flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 whitespace-nowrap tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
              selected
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {option.label}
          </button>
        )
      })}
    </fieldset>
  )
}
