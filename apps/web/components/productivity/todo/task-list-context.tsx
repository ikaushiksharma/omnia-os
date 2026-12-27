'use client'

import type { TaskWithProject } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { CheckCircle2, Sun, Trash2, X } from 'lucide-react'
import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from 'react'
import { ConfirmDialog } from '@/components/productivity/tasks/confirm-dialog'
import { TaskSheet } from './task-sheet'
import {
  useCompletedTasks,
  useCompleteTasks,
  useDeleteTasks,
  useOpenTasks,
  useSaveTasks
} from './use-tasks'

interface TaskListActions {
  selected: ReadonlySet<string>
  toggleSelected: (id: string) => void
  openTask: (id: string) => void
}

const TaskListContext = createContext<TaskListActions | null>(null)

export function useTaskList() {
  const context = useContext(TaskListContext)
  if (!context) throw new Error('useTaskList must be used within TaskListProvider')
  return context
}

/** Gives every task row in it one shared editor and one shared selection. */
export function TaskListProvider({ children }: { children: ReactNode }) {
  const [openId, setOpenId] = useState<string | null>(null)
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const { data: open = [] } = useOpenTasks()
  const { data: completed = [] } = useCompletedTasks()

  const toggleSelected = useCallback((id: string) => {
    setSelected((old) => {
      const next = new Set(old)
      if (!next.delete(id)) next.add(id)
      return next
    })
  }, [])
  const value = useMemo(
    () => ({ selected, toggleSelected, openTask: setOpenId }),
    [selected, toggleSelected]
  )

  return (
    <TaskListContext.Provider value={value}>
      {children}
      <SelectionBar
        tasks={open.filter((t) => selected.has(t.id))}
        onClear={() => setSelected(new Set())}
      />
      <TaskSheet
        task={openId ? [...open, ...completed].find((t) => t.id === openId) : null}
        onClose={() => setOpenId(null)}
      />
    </TaskListContext.Provider>
  )
}

function SelectionBar({ tasks, onClear }: { tasks: TaskWithProject[]; onClear: () => void }) {
  const [confirming, setConfirming] = useState(false)
  const complete = useCompleteTasks()
  const save = useSaveTasks()
  const remove = useDeleteTasks()
  if (tasks.length === 0) return null

  const count = `${tasks.length} task${tasks.length === 1 ? '' : 's'}`
  function run(action: () => void) {
    action()
    onClear()
  }

  return (
    <div className="pointer-events-none sticky bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-2">
      <div
        role="toolbar"
        aria-label="Selected tasks"
        className="pointer-events-auto flex max-w-full items-center gap-2 overflow-x-auto rounded-xl border bg-popover px-3 py-2 shadow-lg"
      >
        <span className="shrink-0 pl-1 text-sm font-medium tabular-nums" aria-live="polite">
          {tasks.length} selected
        </span>
        <span aria-hidden className="h-5 w-px shrink-0 bg-border" />
        <Button
          variant="outline"
          size="sm"
          className="shrink-0"
          onClick={() => run(() => complete(tasks))}
        >
          <CheckCircle2 />
          Complete
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0"
          onClick={() =>
            run(() => save.mutate({ tasks, data: { myDayDate: new Date().toISOString() } }))
          }
        >
          <Sun />
          My Day
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          className="shrink-0 text-destructive"
          onClick={() => setConfirming(true)}
          aria-label="Delete selected tasks"
        >
          <Trash2 />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          className="shrink-0"
          onClick={onClear}
          aria-label="Clear selection"
        >
          <X />
        </Button>
      </div>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Delete ${count}?`}
        description="This can't be undone."
        confirmLabel={`Delete ${count}`}
        onConfirm={() => run(() => remove.mutate(tasks))}
      />
    </div>
  )
}
