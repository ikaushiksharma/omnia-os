'use client'

import { fuzzyFilter, NOTE_TAGS_MAX, normalizeTags } from '@repo/core'
import { cn } from '@repo/ui/lib/utils'
import { X } from 'lucide-react'
import { useId, useMemo, useRef, useState } from 'react'
import { useNoteTags } from './use-notes-queries'

/**
 * Chips plus an input: Enter or comma adds, Backspace on an empty input removes the last one,
 * and existing tags are suggested as you type (so "work" and "Work" don't drift apart).
 */
export function TagInput({
  value,
  onChange,
  disabled
}: {
  value: string[]
  onChange: (tags: string[]) => void
  disabled?: boolean
}) {
  const [draft, setDraft] = useState('')
  const [active, setActive] = useState(0)
  const [focused, setFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const all = useNoteTags()
  const suggestions = useMemo(() => {
    const pool = (all.data ?? []).map((t) => t.tag).filter((t) => !value.includes(t))
    return draft.trim() ? fuzzyFilter(pool, draft, (t) => t, 6) : []
  }, [all.data, draft, value])

  const add = (raw: string) => {
    const next = normalizeTags([...value, ...raw.split(',')])
    if (next.length !== value.length) onChange(next)
    setDraft('')
    setActive(0)
  }
  const remove = (tag: string) => onChange(value.filter((t) => t !== tag))

  return (
    <div className="relative">
      {/* biome-ignore lint/a11y/noStaticElementInteractions: clicking the chip area focuses the input */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: the input inside handles the keyboard */}
      <div
        className="flex min-h-8 flex-wrap items-center gap-1"
        onClick={() => inputRef.current?.focus()}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-0.5 rounded-md bg-muted py-0.5 pr-1 pl-2 text-xs text-muted-foreground"
          >
            #{tag}
            {!disabled && (
              <button
                type="button"
                onClick={() => remove(tag)}
                className="rounded-sm p-0.5 outline-none hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={`Remove tag ${tag}`}
              >
                <X className="size-3" />
              </button>
            )}
          </span>
        ))}
        {!disabled && value.length < NOTE_TAGS_MAX && (
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value)
              setActive(0)
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false)
              if (draft.trim()) add(draft)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ',') {
                e.preventDefault()
                const pick = suggestions[active]
                add(pick && e.key === 'Enter' ? pick : draft)
              } else if (e.key === 'Backspace' && !draft && value.length) {
                remove(value[value.length - 1]!)
              } else if (e.key === 'ArrowDown' && suggestions.length) {
                e.preventDefault()
                setActive((i) => (i + 1) % suggestions.length)
              } else if (e.key === 'ArrowUp' && suggestions.length) {
                e.preventDefault()
                setActive((i) => (i - 1 + suggestions.length) % suggestions.length)
              } else if (e.key === 'Escape') {
                setDraft('')
              }
            }}
            placeholder={value.length ? 'Add tag' : 'Add tags'}
            aria-label="Add a tag"
            role="combobox"
            aria-expanded={focused && suggestions.length > 0}
            aria-controls={listId}
            aria-activedescendant={
              focused && suggestions[active] ? `${listId}-${active}` : undefined
            }
            aria-autocomplete="list"
            className="min-w-24 flex-1 bg-transparent py-1 text-xs outline-none placeholder:text-muted-foreground"
          />
        )}
      </div>
      {focused && suggestions.length > 0 && (
        <div
          id={listId}
          role="listbox"
          tabIndex={-1}
          className="absolute top-full left-0 z-20 mt-1 w-56 rounded-lg border bg-popover p-1 shadow-lg"
        >
          {suggestions.map((s, i) => (
            <div
              key={s}
              id={`${listId}-${i}`}
              role="option"
              tabIndex={-1}
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault()
                add(s)
              }}
              className={cn(
                'cursor-pointer rounded-md px-2 py-1 text-xs',
                i === active && 'bg-muted'
              )}
            >
              #{s}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
