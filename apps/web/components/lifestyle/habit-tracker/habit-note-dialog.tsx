'use client'

import type { Habit, HabitLog, UpsertLogInput } from '@repo/api-client'
import { type DayKey, HABIT_LOG_NOTE_MAX, type UserLogStatus } from '@repo/core'
import { Button } from '@repo/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@repo/ui/components/dialog'
import { Textarea } from '@repo/ui/components/textarea'
import { ToggleGroup, ToggleGroupItem } from '@repo/ui/components/toggle-group'
import { useEffect, useState } from 'react'
import { dayLabel } from './habit-display'

/**
 * A note belongs to a logged day. When the day isn't logged yet, the dialog asks how it went
 * instead of silently recording it as a failure (the old behaviour).
 */
export function HabitNoteDialog({
  habit,
  log,
  date,
  today,
  open,
  onOpenChange,
  onSave
}: {
  habit: Habit
  log: HabitLog | null
  date: DayKey
  today: DayKey
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (input: UpsertLogInput) => void
}) {
  const [note, setNote] = useState('')
  const [status, setStatus] = useState<UserLogStatus>('completed')
  useEffect(() => {
    if (open) {
      setNote(log?.note ?? '')
      setStatus('completed')
    }
  }, [open, log?.note])

  const needsStatus = !log
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {habit.icon} {habit.name}
          </DialogTitle>
          <DialogDescription>Note for {dayLabel(date, today).toLowerCase()}</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            onSave(
              needsStatus ? { status, note: note.trim() || null } : { note: note.trim() || null }
            )
            onOpenChange(false)
          }}
        >
          {needsStatus && (
            <fieldset className="grid gap-2">
              <legend className="mb-2 text-sm font-medium">How did it go?</legend>
              <ToggleGroup
                type="single"
                variant="outline"
                value={status}
                onValueChange={(v) => v && setStatus(v as UserLogStatus)}
              >
                <ToggleGroupItem value="completed">Done</ToggleGroupItem>
                <ToggleGroupItem value="skipped">Skipped</ToggleGroupItem>
                <ToggleGroupItem value="missed">Missed</ToggleGroupItem>
              </ToggleGroup>
            </fieldset>
          )}
          <label className="grid gap-2 text-sm font-medium" htmlFor={`note-${habit.id}`}>
            Note
            <Textarea
              id={`note-${habit.id}`}
              value={note}
              maxLength={HABIT_LOG_NOTE_MAX}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What helped, what got in the way…"
              rows={4}
              autoFocus
            />
          </label>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Save note</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
