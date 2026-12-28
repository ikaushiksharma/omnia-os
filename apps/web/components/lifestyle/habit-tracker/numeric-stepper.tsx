'use client'

import type { Habit, HabitLog } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/components/popover'
import { Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import { RollingNumber } from '@/components/rolling-number'
import { formatAmount } from './habit-display'
import { ProgressRing } from './progress-ring'

/**
 * −/+ by the habit's step, with the value in a ring you can tap to type an exact amount.
 * Going past the target is allowed (10 of 8 glasses is still a good day); stepping down to
 * zero clears the log.
 */
export function NumericStepper({
  habit,
  log,
  onSetValue,
  compact = false
}: {
  habit: Habit
  log: HabitLog | null
  onSetValue: (value: number) => void
  compact?: boolean
}) {
  const value =
    log && (log.status === 'completed' || log.status === 'partial') ? (log.value ?? 0) : 0
  const target = habit.targetValue ?? 1
  const step = habit.stepValue ?? 1
  const done = value >= target
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')

  const round = (n: number) => Math.round(n * 1000) / 1000
  const commit = () => {
    const n = Number(draft)
    if (Number.isFinite(n) && n >= 0) onSetValue(round(n))
    setOpen(false)
  }

  return (
    <div className="flex shrink-0 items-center gap-1">
      {!compact && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-9 rounded-full"
          onClick={() => onSetValue(round(Math.max(0, value - step)))}
          disabled={value <= 0}
          aria-label={`Decrease ${habit.name} by ${formatAmount(step, habit.unit)}`}
        >
          <Minus />
        </Button>
      )}
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (next) setDraft(value ? String(value) : '')
        }}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`${habit.name}: ${formatAmount(value)} of ${formatAmount(target, habit.unit)}. Enter an amount`}
          >
            <ProgressRing
              ratio={value / target}
              size={compact ? 36 : 44}
              stroke={compact ? 3 : 4}
              color={done ? 'var(--viz-good)' : 'var(--viz-warning)'}
            >
              <span className="font-semibold text-xs leading-none">
                <RollingNumber value={value} />
              </span>
            </ProgressRing>
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-60" align="end">
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              commit()
            }}
          >
            <label className="grid gap-1.5 text-sm font-medium" htmlFor={`amount-${habit.id}`}>
              {habit.name}
              <span className="flex items-center gap-2">
                <Input
                  id={`amount-${habit.id}`}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  className="h-9"
                />
                {habit.unit && <span className="text-xs text-muted-foreground">{habit.unit}</span>}
              </span>
            </label>
            <p className="text-xs text-muted-foreground">
              Goal: {formatAmount(target, habit.unit)}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => {
                  onSetValue(target)
                  setOpen(false)
                }}
              >
                Fill goal
              </Button>
              <Button type="submit" size="sm" className="flex-1">
                Save
              </Button>
            </div>
          </form>
        </PopoverContent>
      </Popover>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-9 rounded-full"
        onClick={() => onSetValue(round(value + step))}
        aria-label={`Add ${formatAmount(step, habit.unit)} to ${habit.name}`}
      >
        <Plus />
      </Button>
    </div>
  )
}
