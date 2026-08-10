'use client'

import type { WatchlistListItem } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import { cn } from '@repo/ui/lib/utils'
import { Loader2, Plus, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface Props {
  lists: WatchlistListItem[]
  activeId: string | null
  onSelect: (id: string) => void
  onCreate: (name: string) => void
  isCreating: boolean
}

/**
 * Lists live on one scrolling row rather than in the page's tab bar. The old
 * tab bar grew a tab per list and started wrapping into the content as soon as
 * a third list existed.
 */
export function ListRail({ lists, activeId, onSelect, onCreate, isCreating }: Props) {
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const activeRef = useRef<HTMLButtonElement>(null)

  // A list picked from elsewhere (or one far down a long rail) has to be brought
  // into view, otherwise the selection is invisible. activeId is the trigger:
  // the ref it moves to is not itself reactive.
  // biome-ignore lint/correctness/useExhaustiveDependencies: activeId is the trigger
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [activeId])

  const submit = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    onCreate(trimmed)
    setName('')
    setCreating(false)
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {lists.map((list) => {
          const isActive = list.id === activeId
          return (
            <button
              key={list.id}
              ref={isActive ? activeRef : undefined}
              type="button"
              onClick={() => onSelect(list.id)}
              className={cn(
                'inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
                isActive
                  ? 'border-foreground bg-foreground text-background'
                  : 'border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground'
              )}
            >
              <span className="max-w-[12rem] truncate">{list.name}</span>
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                  isActive ? 'bg-background/20' : 'bg-muted'
                )}
              >
                {list.totalItems}
              </span>
            </button>
          )
        })}

        {!creating && (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-dashed border-border px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
          >
            <Plus className="h-3.5 w-3.5" />
            New list
          </button>
        )}
      </div>

      {creating && (
        <div className="flex max-w-sm items-center gap-2">
          <Input
            autoFocus
            className="h-8"
            placeholder="List name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit()
              if (e.key === 'Escape') {
                setCreating(false)
                setName('')
              }
            }}
            disabled={isCreating}
          />
          <Button size="sm" className="h-8" onClick={submit} disabled={!name.trim() || isCreating}>
            {isCreating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Create'}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            onClick={() => {
              setCreating(false)
              setName('')
            }}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}
    </div>
  )
}
