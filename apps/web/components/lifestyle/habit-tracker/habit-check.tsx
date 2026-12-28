'use client'

import type { DayOutcome } from '@repo/core'
import { CheckTick } from '@repo/ui/components/check-tick'
import { cn } from '@repo/ui/lib/utils'
import { SkipForward, X } from 'lucide-react'
import { useState } from 'react'
import { Burst } from '@/components/burst'
import { canAnimate } from '@/lib/motion'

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
  // Only for a tap that just finished it, never for habits that load already done.
  const [cheer, setCheer] = useState(0)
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
      onClick={() => {
        if (!done && canAnimate()) setCheer((n) => n + 1)
        onToggle()
      }}
      data-done={done}
      disabled={disabled}
      aria-pressed={done}
      aria-label={label}
      title={label}
      className={cn(
        'ui-check group/check flex shrink-0 items-center justify-center rounded-full border-[1.5px] transition-[color,background-color,border-color,transform] duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 active:scale-90 motion-reduce:active:scale-100',
        size === 'md' ? 'size-11' : 'size-9',
        done && 'border-transparent text-white',
        outcome === 'skipped' && 'border-dashed border-[var(--viz-muted)] text-[var(--viz-muted)]',
        outcome === 'missed' && 'border-[var(--viz-critical)] text-[var(--viz-critical)]',
        !done &&
          outcome !== 'skipped' &&
          outcome !== 'missed' &&
          'border-input text-muted-foreground/40 hover:border-[var(--viz-good)] hover:text-[var(--viz-good)]'
      )}
    >
      {outcome === 'skipped' ? (
        <SkipForward className="size-4" />
      ) : outcome === 'missed' ? (
        <X className="size-5" />
      ) : (
        <CheckTick className="size-5" />
      )}
      {done && cheer > 0 && <Burst key={cheer} color="var(--viz-good)" />}
    </button>
  )
}
