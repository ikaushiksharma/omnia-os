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
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@repo/ui/components/sheet'
import { Bookmark, Eye, Layers, MoreHorizontal, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ListCheckboxRow } from './list-checkbox-row'

interface Props {
  count: number
  /** Titles loaded so far; "select" only covers these, not unloaded pages. */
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
    <div className="pointer-events-none sticky bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-2">
      <div
        role="toolbar"
        aria-label="Selection actions"
        className="pointer-events-auto flex max-w-full items-center gap-2 overflow-x-auto rounded-xl border bg-popover px-3 py-2 shadow-lg"
      >
        <span className="shrink-0 pl-1 text-sm font-medium tabular-nums" aria-live="polite">
          {count} selected
        </span>

        <Button
          variant="ghost"
          size="sm"
          className="h-8 shrink-0 text-xs"
          onClick={onSelectAll}
          disabled={count >= visibleCount}
        >
          Select {visibleCount} loaded
        </Button>

        <span aria-hidden className="h-5 w-px shrink-0 bg-border" />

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
          <SheetDescription>
            Adds {itemCount} title{itemCount === 1 ? '' : 's'} to the lists you pick. Nothing is
            removed from the lists they are already in.
          </SheetDescription>
        </SheetHeader>

        <fieldset aria-label="Lists" className="flex flex-col gap-2 overflow-y-auto px-4">
          {lists.map((list) => (
            <ListCheckboxRow
              key={list.id}
              name={list.name}
              checked={selectedIds.has(list.id)}
              onCheckedChange={() => toggle(list.id)}
            >
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                {list.totalItems}
              </span>
            </ListCheckboxRow>
          ))}
        </fieldset>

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
