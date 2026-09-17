'use client'

import { cn } from '@repo/ui/lib/utils'
import { type ReactNode, useEffect, useId, useRef } from 'react'

export interface SuggestionListProps<I> {
  items: I[]
  /** Index of the highlighted option; owned by the typeahead plugin, which handles ↑/↓/Enter. */
  active: number
  onActivate: (index: number) => void
  onSelect: (index: number) => void
  renderItem: (item: I, active: boolean) => ReactNode
  getKey: (item: I) => string
  label: string
  empty?: ReactNode
  loading?: boolean
}

/**
 * A keyboard-driven listbox for editor pop-ups. Focus stays in the editor; the active option is
 * announced via aria-activedescendant.
 */
export function SuggestionList<I>({
  items,
  active,
  onActivate,
  onSelect,
  renderItem,
  getKey,
  label,
  empty,
  loading
}: SuggestionListProps<I>) {
  const listId = useId()
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  return (
    <div
      ref={listRef}
      role="listbox"
      id={listId}
      aria-label={label}
      aria-activedescendant={items.length ? `${listId}-${active}` : undefined}
      tabIndex={-1}
      className="max-h-80 w-72 overflow-y-auto rounded-xl border border-glass-border bg-popover bg-[linear-gradient(rgba(0,0,0,0.06),rgba(0,0,0,0.06))] p-1 text-popover-foreground shadow-xl backdrop-blur-md dark:bg-[linear-gradient(rgba(0,0,0,0.5),rgba(0,0,0,0.5))]"
    >
      {items.length === 0 ? (
        <div className="px-3 py-2 text-sm text-muted-foreground">
          {loading ? 'Searching…' : (empty ?? 'No matches')}
        </div>
      ) : (
        items.map((item, i) => (
          <div
            key={getKey(item)}
            id={`${listId}-${i}`}
            data-index={i}
            role="option"
            aria-selected={i === active}
            tabIndex={-1}
            onMouseEnter={() => onActivate(i)}
            onMouseDown={(e) => {
              // Keep focus (and the selection) in the editor.
              e.preventDefault()
              onSelect(i)
            }}
            className={cn(
              'flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm',
              i === active && 'bg-accent text-accent-foreground'
            )}
          >
            {renderItem(item, i === active)}
          </div>
        ))
      )}
    </div>
  )
}
