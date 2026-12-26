'use client'

import type { Habit } from '@repo/api-client'
import { addDaysKey, type DayKey } from '@repo/core'
import { Button } from '@repo/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@repo/ui/components/dialog'
import { Input } from '@repo/ui/components/input'
import { Label } from '@repo/ui/components/label'
import { type FormEvent, useId, useState } from 'react'
import { usePauseHabits } from './use-habit-actions'

/** A break from one habit, or a holiday from all of them. */
export function PauseDialog({
  habits,
  today,
  open,
  onOpenChange
}: {
  habits: Habit[]
  today: DayKey
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {habits.length === 1 ? `Pause “${habits[0]?.name}”` : 'Take a break'}
          </DialogTitle>
          <DialogDescription>
            {habits.length === 1 ? 'It leaves' : `All ${habits.length} habits leave`} your daily
            list, and no streak is lost.
          </DialogDescription>
        </DialogHeader>
        {/* Mounted with the dialog, so it always opens on today's date. */}
        <PauseForm habits={habits} today={today} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function PauseForm({
  habits,
  today,
  onDone
}: {
  habits: Habit[]
  today: DayKey
  onDone: () => void
}) {
  const id = useId()
  const [from, setFrom] = useState<DayKey>(today)
  const [to, setTo] = useState('')
  const { pause } = usePauseHabits()

  function submit(event: FormEvent) {
    event.preventDefault()
    pause.mutate({ ids: habits.map((h) => h.id), from, to: to || undefined }, { onSuccess: onDone })
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="grid content-start gap-2">
          <Label htmlFor={`${id}-from`}>From</Label>
          <Input
            id={`${id}-from`}
            type="date"
            required
            // A week back, for a break that has already started.
            min={addDaysKey(today, -7)}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div className="grid content-start gap-2">
          <Label htmlFor={`${id}-to`}>Last day (optional)</Label>
          <Input
            id={`${id}-to`}
            type="date"
            min={from}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Without a last day, the break lasts until you resume.
      </p>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={pause.isPending || habits.length === 0}>
          Pause
        </Button>
      </DialogFooter>
    </form>
  )
}
