'use client'

import type { WatchlistListItem } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@repo/ui/components/dropdown-menu'
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@repo/ui/components/sheet'
import { cn } from '@repo/ui/lib/utils'
import { Bookmark, Check, Eye, Layers, MoreHorizontal, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'

interface Props {
  count: number
  /** Total on screen, so "select all" has something to select. */
  visibleCount: number
  listName: string
  onMarkWatched: () => void
  onMarkWantToWatch: () => void
  onAddToLists: () => void
  onRemoveFromList: () => void
  onRemoveEverywhere: () => void
  onSelectAll: () => void
  onClear: () => void
}

/**
 * Appears only once something is selected. Bulk edits used to be limited to
 * "mark the entire list", which is unusable once a list holds a mix.
 */
export function SelectionToolbar({
  count,
  visibleCount,
  listName,
  onMarkWatched,
  onMarkWantToWatch,
  onAddToLists,
  onRemoveFromList,
  onRemoveEverywhere,
  onSelectAll,
  onClear
}: Props) {
  if (count === 0) return null

  return (
    <div className="pointer-events-none sticky bottom-4 z-40 flex justify-center px-2">
      <div className="pointer-events-auto flex max-w-full items-center gap-2 overflow-x-auto rounded-full border bg-background/95 px-3 py-2 shadow-lg backdrop-blur-md">
        <span className="shrink-0 pl-1 text-sm font-medium tabular-nums">{count} selected</span>

        <Button
          variant="ghost"
          size="sm"
          className="h-8 shrink-0 text-xs"
          onClick={onSelectAll}
          disabled={count >= visibleCount}
        >
          Select all {visibleCount}
        </Button>

        <span className="h-5 w-px shrink-0 bg-border" />

        <Button
          variant="outline"
          size="sm"
          className="h-8 shrink-0 gap-1.5 text-xs"
          onClick={onMarkWatched}
        >
          <Eye className="h-3.5 w-3.5" />
          Watched
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-8 shrink-0 gap-1.5 text-xs"
          onClick={onMarkWantToWatch}
        >
          <Bookmark className="h-3.5 w-3.5" />
          Want to watch
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0"
              aria-label="More bulk actions"
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top">
            <DropdownMenuItem onClick={onAddToLists}>
              <Layers className="h-3.5 w-3.5" />
              Add to lists…
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onRemoveFromList}>
              <Trash2 className="h-3.5 w-3.5" />
              Remove from {listName}
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={onRemoveEverywhere}>
              <Trash2 className="h-3.5 w-3.5" />
              Remove from all lists
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={onClear}
          aria-label="Clear selection"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

interface BulkAddProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  lists: WatchlistListItem[]
  itemCount: number
  isPending: boolean
  onSubmit: (watchlistIds: string[]) => void
}

/** Add-only, so a mixed selection cannot silently lose memberships it had. */
export function BulkAddToListsSheet({
  open,
  onOpenChange,
  lists,
  itemCount,
  isPending,
  onSubmit
}: BulkAddProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (open) setSelectedIds(new Set())
  }, [open])

  const toggle = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex flex-col">
        <SheetHeader>
          <SheetTitle>Add to lists</SheetTitle>
          <p className="text-sm text-muted-foreground">
            Adds {itemCount} title{itemCount === 1 ? '' : 's'} to the lists you pick. Nothing is
            removed from the lists they are already in.
          </p>
        </SheetHeader>

        <div className="flex flex-col gap-2 overflow-y-auto px-4">
          {lists.map((list) => {
            const checked = selectedIds.has(list.id)
            return (
              <button
                key={list.id}
                type="button"
                onClick={() => toggle(list.id)}
                className={cn(
                  'flex items-center gap-3 rounded-md border px-3 py-2.5 text-left transition-colors',
                  checked ? 'border-foreground/40 bg-muted/60' : 'hover:bg-muted/40'
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                    checked
                      ? 'border-foreground bg-foreground text-background'
                      : 'border-muted-foreground/40'
                  )}
                >
                  {checked && <Check className="h-3 w-3" />}
                </span>
                <span className="flex-1 truncate text-sm font-medium">{list.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{list.totalItems}</span>
              </button>
            )
          })}
        </div>

        <SheetFooter className="mt-auto px-4">
          <Button
            className="w-full"
            disabled={selectedIds.size === 0 || isPending}
            onClick={() => onSubmit([...selectedIds])}
          >
            {isPending
              ? 'Adding…'
              : `Add to ${selectedIds.size} list${selectedIds.size === 1 ? '' : 's'}`}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
