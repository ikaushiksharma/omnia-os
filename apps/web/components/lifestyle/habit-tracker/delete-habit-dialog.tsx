'use client'

import type { Habit } from '@repo/api-client'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@repo/ui/components/alert-dialog'
import { Button } from '@repo/ui/components/button'
import { useArchiveHabit, useDeleteHabit } from './use-habit-actions'

/** Deleting erases every log. The dialog leads with archiving, which keeps them. */
export function DeleteHabitDialog({
  habit,
  open,
  onOpenChange,
  onDeleted
}: {
  habit: Habit
  open: boolean
  onOpenChange: (open: boolean) => void
  onDeleted?: () => void
}) {
  const remove = useDeleteHabit()
  const { archive } = useArchiveHabit()
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{habit.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently erases the habit and its entire history, including streaks and notes.
            {!habit.archivedAt && ' Archiving hides it but keeps everything.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          {!habit.archivedAt && (
            <Button
              variant="outline"
              onClick={() => {
                archive.mutate(habit)
                onOpenChange(false)
                onDeleted?.()
              }}
            >
              Archive instead
            </Button>
          )}
          <AlertDialogAction
            variant="destructive"
            onClick={() => remove.mutate(habit, { onSuccess: () => onDeleted?.() })}
          >
            Delete forever
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
