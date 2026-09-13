'use client'

import { cn } from '@repo/ui/lib/utils'
import { type ReactNode, useEffect, useId, useImperativeHandle, useRef, useState } from 'react'

export interface SuggestionListHandle {
  onKeyDown(event: KeyboardEvent): boolean
}

export interface SuggestionListProps<I> {
  items: I[]
  command: (item: I) => void
  renderItem: (item: I, active: boolean) => ReactNode
  getKey: (item: I) => string
  label: string
  empty?: ReactNode
  loading?: boolean
  ref?: React.Ref<SuggestionListHandle>
}

/**
 * A keyboard-driven listbox for editor pop-ups. Focus stays in the editor; ↑/↓ move the
 * active option (announced via aria-activedescendant), Enter/Tab picks it.
 */
export function SuggestionList<I>({
  items,
  command,
  renderItem,
  getKey,
  label,
  empty,
  loading,
  ref
}: SuggestionListProps<I>) {
  const [active, setActive] = useState(0)
  const listId = useId()
  const listRef = useRef<HTMLDivElement>(null)

  // A new result set starts at the top.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset when the items change
  useEffect(() => setActive(0), [items])
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  useImperativeHandle(ref, () => ({
    onKeyDown(event) {
      if (items.length === 0) return false
      if (event.key === 'ArrowDown') {
        setActive((i) => (i + 1) % items.length)
        return true
      }
      if (event.key === 'ArrowUp') {
        setActive((i) => (i - 1 + items.length) % items.length)
        return true
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        const item = items[active]
        if (item) command(item)
        return true
      }
      return false
    }
  }))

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
            onMouseEnter={() => setActive(i)}
            onMouseDown={(e) => {
              // Keep focus (and the selection) in the editor.
              e.preventDefault()
              command(item)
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
