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
  /** Resolves once the list exists; rejects on failure so the typed name survives. */
  onCreate: (name: string) => Promise<unknown>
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

  const [overflow, setOverflow] = useState({ start: false, end: false })
  const railRef = useRef<HTMLDivElement>(null)

  // The scrollbar is hidden, so edge fades are the only cue that more lists exist.
  // biome-ignore lint/correctness/useExhaustiveDependencies: lists/creating change the rail width
  useEffect(() => {
    const el = railRef.current
    if (!el) return
    const update = () =>
      setOverflow({
        start: el.scrollLeft > 4,
        end: el.scrollLeft + el.clientWidth < el.scrollWidth - 4
      })
    update()
    el.addEventListener('scroll', update, { passive: true })
    const obs = new ResizeObserver(update)
    obs.observe(el)
    return () => {
      el.removeEventListener('scroll', update)
      obs.disconnect()
    }
  }, [lists.length, creating])

  const submit = async () => {
    const trimmed = name.trim()
    if (!trimmed || isCreating) return
    try {
      await onCreate(trimmed)
      setName('')
      setCreating(false)
    } catch {
      // The caller toasts the error; keep the input open with the name intact.
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <div
          ref={railRef}
          className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {lists.map((list) => {
            const isActive = list.id === activeId
            return (
              <button
                key={list.id}
                ref={isActive ? activeRef : undefined}
                type="button"
                aria-pressed={isActive}
                onClick={() => onSelect(list.id)}
                className={cn(
                  'inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-border bg-card text-muted-foreground hover:border-foreground/40 hover:text-foreground'
                )}
              >
                <span className="max-w-[12rem] truncate">{list.name}</span>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums',
                    isActive ? 'bg-background text-foreground' : 'bg-muted'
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
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-dashed border-border px-3.5 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
            >
              <Plus className="h-3.5 w-3.5" />
              New list
            </button>
          )}
        </div>
        <div
          aria-hidden
          className={cn(
            'pointer-events-none absolute inset-y-0 left-0 w-8 bg-linear-to-r from-background to-transparent transition-opacity',
            overflow.start ? 'opacity-100' : 'opacity-0'
          )}
        />
        <div
          aria-hidden
          className={cn(
            'pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-background to-transparent transition-opacity',
            overflow.end ? 'opacity-100' : 'opacity-0'
          )}
        />
      </div>

      {creating && (
        <div className="flex max-w-sm items-center gap-2">
          <Input
            autoFocus
            className="h-9"
            aria-label="New list name"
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
          <Button size="sm" className="h-9" onClick={submit} disabled={!name.trim() || isCreating}>
            {isCreating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-label="Creating" />
            ) : (
              'Create'
            )}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label="Cancel new list"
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
