'use client'

import type { AddToWatchlistInput, WatchItemStatus, WatchlistListItem } from '@repo/api-client'
import { ApiError, watchlistApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@repo/ui/components/sheet'
import { TooltipProvider } from '@repo/ui/components/tooltip'
import { cn } from '@repo/ui/lib/utils'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Loader2, Plus } from 'lucide-react'
import Image from 'next/image'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { StatusToggle } from './media-card'
import { titleKey, watchlistQueryKeys } from './watchlist-keys'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: AddToWatchlistInput | null
  /** Lists currently holding the title; drives the pre-checked boxes. */
  currentListIds: string[]
  currentStatus: WatchItemStatus | null
  isSubmitting: boolean
  onSubmit: (watchlistIds: string[], status: WatchItemStatus) => void
}

function sameMembership(a: Set<string>, b: string[]): boolean {
  return a.size === b.length && b.every((id) => a.has(id))
}

export function ItemListsSheet({
  open,
  onOpenChange,
  item,
  currentListIds,
  currentStatus,
  isSubmitting,
  onSubmit
}: Props) {
  const queryClient = useQueryClient()
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [status, setStatus] = useState<WatchItemStatus>('WANT_TO_WATCH')
  const [newListName, setNewListName] = useState('')
  const [showNewList, setShowNewList] = useState(false)
  // Which (item, opening) the form state belongs to. Without this the sheet
  // carried the previous title's ticks into the next one.
  const [loadedFor, setLoadedFor] = useState<string | null>(null)

  const sessionKey = open && item ? titleKey(item) : null

  useEffect(() => {
    if (!sessionKey) {
      if (loadedFor !== null) setLoadedFor(null)
      return
    }
    if (loadedFor === sessionKey) return
    setSelectedIds(new Set(currentListIds))
    setStatus(currentStatus ?? 'WANT_TO_WATCH')
    setNewListName('')
    setShowNewList(false)
    setLoadedFor(sessionKey)
  }, [sessionKey, loadedFor, currentListIds, currentStatus])

  const { data: lists = [], isLoading } = useQuery({
    queryKey: watchlistQueryKeys.lists,
    queryFn: watchlistApi.getLists,
    enabled: open
  })

  const createListMutation = useMutation({
    mutationFn: (name: string) => watchlistApi.createList(name),
    onSuccess: (newList) => {
      queryClient.setQueryData<WatchlistListItem[]>(watchlistQueryKeys.lists, (prev = []) => [
        ...prev,
        newList
      ])
      setSelectedIds((prev) => new Set([...prev, newList.id]))
      setNewListName('')
      setShowNewList(false)
      toast.success(`Created "${newList.name}"`)
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create list')
    }
  })

  const toggleId = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const added = [...selectedIds].filter((id) => !currentListIds.includes(id)).length
  const dropped = currentListIds.filter((id) => !selectedIds.has(id)).length
  const membershipUnchanged = sameMembership(selectedIds, currentListIds)
  const statusUnchanged = currentStatus !== null && status === currentStatus
  // Nothing checked on a title that was never saved is not a save at all.
  const nothingToDo =
    (membershipUnchanged && statusUnchanged) ||
    (selectedIds.size === 0 && currentListIds.length === 0)
  const removesEverything = selectedIds.size === 0 && currentListIds.length > 0

  const submitLabel = removesEverything
    ? 'Remove from watchlist'
    : membershipUnchanged
      ? 'Update status'
      : `Save to ${selectedIds.size} list${selectedIds.size === 1 ? '' : 's'}`

  const handleSubmit = () => {
    if (!item || nothingToDo) return
    onSubmit([...selectedIds], status)
  }

  const handleCreateAndSelect = () => {
    const name = newListName.trim()
    if (!name) return
    createListMutation.mutate(name)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex flex-col">
        <SheetHeader className="pb-0">
          <SheetTitle>{currentListIds.length ? 'Edit lists' : 'Save to your lists'}</SheetTitle>
          {item && (
            <div className="mt-1 flex items-center gap-3">
              <div className="relative h-16 w-11 shrink-0 overflow-hidden rounded bg-muted">
                {item.posterUrl ? (
                  <Image src={item.posterUrl} alt="" fill className="object-cover" sizes="44px" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-lg">🎬</span>
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{item.title}</p>
                <p className="text-xs text-muted-foreground">
                  {item.releaseDate ? item.releaseDate.slice(0, 4) : 'N/A'} ·{' '}
                  {item.mediaType === 'movie' ? 'Movie' : 'TV'}
                </p>
              </div>
            </div>
          )}
        </SheetHeader>

        <div className="flex flex-col gap-4 overflow-y-auto px-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">Watch status</span>
            <TooltipProvider disableHoverableContent>
              <StatusToggle status={status} size="md" onChange={setStatus} />
            </TooltipProvider>
            <p className="text-xs text-muted-foreground">
              A title has one status everywhere — changing it here updates every list it is in.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-muted-foreground">Lists</span>
            {isLoading ? (
              <p className="py-4 text-sm text-muted-foreground">Loading lists…</p>
            ) : lists.length === 0 ? (
              <p className="py-2 text-sm text-muted-foreground">
                You have no lists yet — create one below.
              </p>
            ) : (
              lists.map((list) => {
                const checked = selectedIds.has(list.id)
                const wasIn = currentListIds.includes(list.id)
                return (
                  <button
                    key={list.id}
                    type="button"
                    onClick={() => toggleId(list.id)}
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
                    {wasIn && !checked && (
                      <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-destructive">
                        Removing
                      </span>
                    )}
                    {!wasIn && checked && (
                      <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-emerald-600">
                        Adding
                      </span>
                    )}
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {list.totalItems}
                    </span>
                  </button>
                )
              })
            )}

            {showNewList ? (
              <div className="mt-1 flex gap-2">
                <Input
                  autoFocus
                  placeholder="List name"
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateAndSelect()
                    if (e.key === 'Escape') {
                      setShowNewList(false)
                      setNewListName('')
                    }
                  }}
                  disabled={createListMutation.isPending}
                />
                <Button
                  size="sm"
                  onClick={handleCreateAndSelect}
                  disabled={!newListName.trim() || createListMutation.isPending}
                >
                  {createListMutation.isPending ? 'Creating…' : 'Create'}
                </Button>
              </div>
            ) : (
              <button
                type="button"
                className="mt-1 flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
                onClick={() => setShowNewList(true)}
              >
                <Plus className="h-4 w-4" />
                New list
              </button>
            )}
          </div>
        </div>

        <SheetFooter className="mt-auto gap-2 px-4">
          {(added > 0 || dropped > 0) && (
            <p className="text-xs text-muted-foreground">
              {added > 0 && `Adding to ${added} list${added === 1 ? '' : 's'}`}
              {added > 0 && dropped > 0 && ' · '}
              {dropped > 0 && `Removing from ${dropped} list${dropped === 1 ? '' : 's'}`}
            </p>
          )}
          {removesEverything && (
            <p className="text-xs text-destructive">
              This drops the title from your watchlist entirely.
            </p>
          )}
          <Button
            className="w-full"
            variant={removesEverything ? 'destructive' : 'default'}
            onClick={handleSubmit}
            disabled={nothingToDo || isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving…
              </>
            ) : (
              submitLabel
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
