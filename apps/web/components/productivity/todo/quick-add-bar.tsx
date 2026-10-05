'use client'

import { type CreateQuickTaskInput, tasksApi } from '@repo/api-client'
import { cn } from '@repo/ui/lib/utils'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader2, Plus } from 'lucide-react'
import type * as React from 'react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'

interface QuickAddBarProps {
  placeholder?: string
  /** Extra fields sent with every task, e.g. the matrix quadrant. */
  defaults?: Omit<CreateQuickTaskInput, 'title'>
  /** Rendered at the end of the bar, e.g. a quadrant picker. */
  accessory?: React.ReactNode
  onCreated?: () => void
  className?: string
}

/** Creates a personal task. The API always plans quick tasks for today. */
export function QuickAddBar({
  placeholder = 'Add a task',
  defaults,
  accessory,
  onCreated,
  className
}: QuickAddBarProps) {
  const qc = useQueryClient()
  const [value, setValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const create = useMutation({
    mutationFn: (title: string) => tasksApi.createQuickTask({ ...defaults, title }),
    onSuccess: () => {
      setValue('')
      qc.invalidateQueries({ queryKey: ['my-day'] })
      qc.invalidateQueries({ queryKey: ['inbox-tasks'] })
      qc.invalidateQueries({ queryKey: ['eisenhower'] })
      onCreated?.()
      requestAnimationFrame(() => inputRef.current?.focus())
    },
    onError: () => toast.error("Couldn't add the task. Try again.")
  })

  function submit() {
    const title = value.trim()
    if (!title || create.isPending) return
    create.mutate(title)
  }

  return (
    <div
      className={cn(
        'flex items-center gap-2 rounded-lg border border-input bg-card py-1.5 pr-1.5 pl-3 shadow-2xs transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20',
        className
      )}
    >
      {create.isPending ? (
        <Loader2
          className="size-4 shrink-0 animate-spin text-muted-foreground motion-reduce:animate-none"
          aria-hidden
        />
      ) : (
        <Plus className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      )}
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit()
          if (e.key === 'Escape') {
            setValue('')
            inputRef.current?.blur()
          }
        }}
        aria-label="New task title"
        placeholder={placeholder}
        disabled={create.isPending}
        className="h-7 min-w-0 flex-1 bg-transparent text-sm placeholder:text-muted-foreground focus:outline-none disabled:opacity-50"
      />
      {value.trim() && (
        <kbd className="hidden h-5 items-center rounded border bg-muted px-1.5 font-mono text-xs text-muted-foreground sm:inline-flex">
          Enter
        </kbd>
      )}
      {accessory}
    </div>
  )
}
