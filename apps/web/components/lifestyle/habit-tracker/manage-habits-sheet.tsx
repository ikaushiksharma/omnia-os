'use client'

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Habit } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from '@repo/ui/components/sheet'
import { Skeleton } from '@repo/ui/components/skeleton'
import { ErrorState } from '@repo/ui/components/state'
import { cn } from '@repo/ui/lib/utils'
import { Archive, ArchiveRestore, GripVertical, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { DeleteHabitDialog } from './delete-habit-dialog'
import { frequencyLabel } from './habit-display'
import { HabitIcon } from './habit-icon'
import { useArchiveHabit, useReorderHabits } from './use-habit-actions'
import { useHabitList } from './use-habit-queries'

function SortableHabit({ habit, onEdit }: { habit: Habit; onEdit: (h: Habit) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: habit.id
  })
  const { archive } = useArchiveHabit()
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'flex items-center gap-2 rounded-xl border border-border bg-card p-2',
        isDragging && 'z-10 shadow-lg ring-2 ring-primary/40'
      )}
    >
      <button
        type="button"
        className="flex size-9 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
        aria-label={`Reorder ${habit.name}. Press space, then arrow keys to move`}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" />
      </button>
      <HabitIcon habit={habit} className="size-8 text-base" />
      <span className="grid min-w-0 flex-1">
        <span className="truncate text-sm">{habit.name}</span>
        <span className="truncate text-xs text-muted-foreground">{frequencyLabel(habit)}</span>
      </span>
      <Button
        variant="ghost"
        size="icon"
        className="size-9"
        onClick={() => onEdit(habit)}
        aria-label={`Edit ${habit.name}`}
      >
        <Pencil />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="size-9"
        onClick={() => archive.mutate(habit)}
        aria-label={`Archive ${habit.name}`}
      >
        <Archive />
      </Button>
    </li>
  )
}

export function ManageHabitsSheet({
  open,
  onOpenChange,
  onEdit
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onEdit: (habit: Habit) => void
}) {
  const active = useHabitList(false)
  const all = useHabitList(true)
  const reorder = useReorderHabits()
  const { unarchive } = useArchiveHabit()
  const [deleting, setDeleting] = useState<Habit | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )
  const archived = (all.data ?? []).filter((h) => h.archivedAt)
  const habits = active.data ?? []

  const onDragEnd = ({ active: a, over }: DragEndEvent) => {
    if (!over || a.id === over.id) return
    const from = habits.findIndex((h) => h.id === a.id)
    const to = habits.findIndex((h) => h.id === over.id)
    if (from < 0 || to < 0) return
    reorder.mutate(arrayMove(habits, from, to).map((h) => h.id))
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader className="border-b border-border">
          <SheetTitle>Manage habits</SheetTitle>
          <SheetDescription>
            Drag to set the order they appear in. Archived habits keep their history.
          </SheetDescription>
        </SheetHeader>
        <div className="grid gap-6 p-4">
          <section className="grid gap-2" aria-labelledby="active-habits">
            <h3 id="active-habits" className="font-medium text-sm">
              Active
            </h3>
            {active.isLoading ? (
              <Skeleton className="h-40 w-full rounded-xl" />
            ) : active.isError ? (
              <ErrorState
                compact
                title="Couldn't load your habits"
                onRetry={() => active.refetch()}
                className="rounded-xl border"
              />
            ) : habits.length === 0 ? (
              <p className="text-sm text-muted-foreground">No active habits.</p>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={onDragEnd}
              >
                <SortableContext
                  items={habits.map((h) => h.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <ul className="grid gap-2">
                    {habits.map((h) => (
                      <SortableHabit key={h.id} habit={h} onEdit={onEdit} />
                    ))}
                  </ul>
                </SortableContext>
              </DndContext>
            )}
          </section>

          {all.isError && (
            <ErrorState
              compact
              title="Couldn't load archived habits"
              onRetry={() => all.refetch()}
              className="rounded-xl border"
            />
          )}
          {archived.length > 0 && (
            <section className="grid gap-2" aria-labelledby="archived-habits">
              <h3 id="archived-habits" className="font-medium text-sm">
                Archived
              </h3>
              <ul className="grid gap-2">
                {archived.map((h) => (
                  <li
                    key={h.id}
                    className="flex items-center gap-2 rounded-xl border border-dashed border-border p-2"
                  >
                    <HabitIcon habit={h} className="size-8 text-base opacity-60" />
                    <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
                      {h.name}
                    </span>
                    <Button variant="ghost" size="sm" onClick={() => unarchive.mutate(h.id)}>
                      <ArchiveRestore /> Restore
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-9 text-destructive"
                      onClick={() => setDeleting(h)}
                      aria-label={`Delete ${h.name} forever`}
                    >
                      <Trash2 />
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        {deleting && (
          <DeleteHabitDialog
            habit={deleting}
            open
            onOpenChange={(o) => !o && setDeleting(null)}
            onDeleted={() => setDeleting(null)}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}
