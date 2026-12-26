'use client'

import type { Subtask } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Label } from '@repo/ui/components/label'
import { Textarea } from '@repo/ui/components/textarea'
import { cn } from '@repo/ui/lib/utils'
import { Plus, X } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'

const BARE_INPUT =
  'min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground'

/**
 * Text being edited. It saves when the field loses focus and also when it goes away, so closing
 * the editor with Escape never drops what was typed. A failed save keeps the text.
 */
export function useDraft(saved: string, onSave: (value: string) => void) {
  const [draft, setDraft] = useState(saved)
  const latest = useRef({ draft, saved, onSave })
  latest.current = { draft, saved, onSave }

  const commit = useCallback(() => {
    const { draft, saved, onSave } = latest.current
    if (draft !== saved) onSave(draft)
  }, [])
  useEffect(() => commit, [commit])

  return { draft, setDraft, commit }
}

export function DraftTextarea({
  label,
  value,
  placeholder,
  rows,
  onSave
}: {
  label: string
  value: string
  placeholder: string
  rows: number
  onSave: (value: string) => void
}) {
  const id = useId()
  const { draft, setDraft, commit } = useDraft(value, onSave)
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      <Textarea
        id={id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        placeholder={placeholder}
        rows={rows}
        className="resize-none"
      />
    </div>
  )
}

export function LabelInput({
  labels,
  onUpdate
}: {
  labels: string[]
  onUpdate: (labels: string[]) => void
}) {
  const id = useId()
  const [input, setInput] = useState('')

  function add() {
    const label = input.trim()
    if (label && !labels.includes(label)) onUpdate([...labels, label])
    setInput('')
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        Labels
      </Label>
      <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-input bg-card px-2 py-1.5 focus-within:border-ring">
        {labels.map((label) => (
          <span
            key={label}
            className="inline-flex items-center gap-1 rounded-md bg-muted py-0.5 pr-0.5 pl-2 text-xs font-medium"
          >
            {label}
            <button
              type="button"
              aria-label={`Remove label ${label}`}
              onClick={() => onUpdate(labels.filter((x) => x !== label))}
              className="inline-flex size-5 items-center justify-center rounded text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <X className="size-3" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault()
              add()
            }
          }}
          onBlur={add}
          placeholder={labels.length ? 'Add label' : 'Type a label, press Enter'}
          className={cn(BARE_INPUT, 'min-w-30 px-1')}
        />
      </div>
    </div>
  )
}

function SubtaskRow({
  subtask,
  onChange,
  onRemove
}: {
  subtask: Subtask
  onChange: (fields: Partial<Subtask>) => void
  onRemove: () => void
}) {
  const { draft, setDraft, commit } = useDraft(subtask.title, (title) => {
    if (title.trim()) onChange({ title: title.trim() })
  })
  return (
    <li className="group flex items-center gap-2 px-2 py-1">
      <input
        type="checkbox"
        checked={subtask.done}
        aria-label={subtask.title}
        onChange={(e) => onChange({ done: e.target.checked })}
        className="size-4 shrink-0 accent-success"
      />
      <input
        value={draft}
        aria-label="Subtask title"
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
        className={cn(BARE_INPUT, subtask.done && 'text-muted-foreground line-through')}
      />
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label={`Remove ${subtask.title}`}
        onClick={onRemove}
        className="text-muted-foreground opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
      >
        <X />
      </Button>
    </li>
  )
}

export function SubtaskList({
  subtasks,
  onUpdate
}: {
  subtasks: Subtask[]
  onUpdate: (subtasks: Subtask[]) => void
}) {
  const id = useId()
  const [input, setInput] = useState('')
  const done = subtasks.filter((s) => s.done).length

  function add() {
    const title = input.trim()
    if (title) onUpdate([...subtasks, { id: crypto.randomUUID(), title, done: false }])
    setInput('')
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <Label htmlFor={id} className="text-xs">
          Subtasks
        </Label>
        {subtasks.length > 0 && (
          <span className="tabular-nums">
            {done} of {subtasks.length} done
          </span>
        )}
      </div>
      <div className="rounded-md border border-input bg-card py-1">
        <ul>
          {subtasks.map((subtask) => (
            <SubtaskRow
              key={subtask.id}
              subtask={subtask}
              onChange={(fields) =>
                onUpdate(subtasks.map((s) => (s.id === subtask.id ? { ...s, ...fields } : s)))
              }
              onRemove={() => onUpdate(subtasks.filter((s) => s.id !== subtask.id))}
            />
          ))}
        </ul>
        <div className="flex items-center gap-2 px-2 py-1">
          <Plus className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <input
            id={id}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') add()
            }}
            onBlur={add}
            placeholder="Add a subtask"
            className={BARE_INPUT}
          />
        </div>
      </div>
    </div>
  )
}
