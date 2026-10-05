'use client'

import type { DayOutcome } from '@repo/core'
import { cn } from '@repo/ui/lib/utils'
import { Check, SkipForward, X } from 'lucide-react'

/**
 * The boolean habit control: a 44px target (thumb-sized), whose state is carried by an icon
 * as well as colour. Tapping toggles done or not logged; skip/missed live in the row menu.
 */
export function HabitCheck({
  outcome,
  name,
  onToggle,
  disabled,
  size = 'md'
}: {
  outcome: DayOutcome
  name: string
  onToggle: () => void
  disabled?: boolean
  size?: 'sm' | 'md'
}) {
  const done = outcome === 'completed'
  const label =
    outcome === 'completed'
      ? `${name}: done. Undo`
      : outcome === 'skipped'
        ? `${name}: skipped. Mark done`
        : outcome === 'missed'
          ? `${name}: missed. Mark done`
          : `Mark ${name} done`
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-pressed={done}
      aria-label={label}
      title={label}
      className={cn(
        'group/check flex shrink-0 items-center justify-center rounded-full border-2 transition-[color,background-color,border-color,transform] duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 active:scale-90 motion-reduce:active:scale-100',
        size === 'md' ? 'size-11' : 'size-9',
        done && 'border-transparent text-white',
        outcome === 'skipped' && 'border-dashed border-[var(--viz-muted)] text-[var(--viz-muted)]',
        outcome === 'missed' && 'border-[var(--viz-critical)] text-[var(--viz-critical)]',
        !done &&
          outcome !== 'skipped' &&
          outcome !== 'missed' &&
          'border-muted-foreground/50 bg-background text-transparent hover:border-[var(--viz-good)] hover:text-[var(--viz-good)]'
      )}
      style={done ? { backgroundColor: 'var(--viz-good)' } : undefined}
    >
      {outcome === 'skipped' ? (
        <SkipForward className="size-4" />
      ) : outcome === 'missed' ? (
        <X className="size-5" />
      ) : (
        <Check className={cn('size-5 transition-transform', done && 'scale-110')} strokeWidth={3} />
      )}
    </button>
  )
}
