'use client'

import type { AddToWatchlistInput, WatchlistItem, WatchlistListItem } from '@repo/api-client'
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
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: AddToWatchlistInput | null
  onSuccess: (saved: WatchlistItem[]) => void
}

export function WatchlistMultiSelectSheet({ open, onOpenChange, item, onSuccess }: Props) {
  const queryClient = useQueryClient()
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [newListName, setNewListName] = useState('')
  const [showNewList, setShowNewList] = useState(false)

  const { data: lists = [], isLoading } = useQuery({
    queryKey: ['watchlist', 'lists'],
    queryFn: watchlistApi.getLists,
    enabled: open
  })

  const createListMutation = useMutation({
    mutationFn: (name: string) => watchlistApi.createList(name),
    onSuccess: (newList) => {
      queryClient.setQueryData<WatchlistListItem[]>(['watchlist', 'lists'], (prev = []) => [
        ...prev,
        newList
      ])
      setSelectedIds((prev) => new Set([...prev, newList.id]))
      setNewListName('')
      setShowNewList(false)
      toast.success(`Created "${newList.name}"`)
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create watchlist')
    }
  })

  const addMutation = useMutation({
    mutationFn: (dto: AddToWatchlistInput) => watchlistApi.add(dto),
    onSuccess: (saved) => {
      onSuccess(saved)
      setSelectedIds(new Set())
      onOpenChange(false)
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to add item')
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

  const handleAdd = () => {
    if (!item || selectedIds.size === 0) return
    addMutation.mutate({ ...item, watchlistIds: Array.from(selectedIds) })
  }

  const handleCreateAndSelect = () => {
    const name = newListName.trim()
    if (!name) return
    createListMutation.mutate(name)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Add to Watchlist</SheetTitle>
          <p className="text-sm text-muted-foreground">
            Select one or more watchlists to add &ldquo;{item?.title}&rdquo; to.
          </p>
          {item?.status && (
            <p className="text-sm text-muted-foreground">
              It will be saved as{' '}
              <span className="font-medium text-foreground">
                {item.status === 'WATCHED' ? 'Watched' : 'Want to Watch'}
              </span>
              .
            </p>
          )}
        </SheetHeader>

        <div className="flex flex-col gap-2 px-4 mt-2">
          {isLoading ? (
            <p className="text-sm text-muted-foreground py-4">Loading watchlists…</p>
          ) : lists.length === 0 ? (
            <p className="text-sm text-muted-foreground py-2">No watchlists yet.</p>
          ) : (
            lists.map((list) => (
              <label
                key={list.id}
                className="flex items-center gap-3 rounded-md border px-3 py-2.5 cursor-pointer hover:bg-muted/50 transition-colors"
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-foreground"
                  checked={selectedIds.has(list.id)}
                  onChange={() => toggleId(list.id)}
                />
                <span className="flex-1 text-sm font-medium">{list.name}</span>
                <span className="text-xs text-muted-foreground">{list.totalItems} items</span>
              </label>
            ))
          )}

          {showNewList ? (
            <div className="flex gap-2 mt-1">
              <Input
                placeholder="Watchlist name"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreateAndSelect()}
                disabled={createListMutation.isPending}
              />
              <Button
                size="sm"
                onClick={handleCreateAndSelect}
                disabled={!newListName.trim() || createListMutation.isPending}
              >
                {createListMutation.isPending ? 'Creating…' : 'Create'}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setShowNewList(false)
                  setNewListName('')
                }}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <button
              type="button"
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mt-1 transition-colors"
              onClick={() => setShowNewList(true)}
            >
              <Plus className="h-4 w-4" />
              New watchlist
            </button>
          )}
        </div>

        <SheetFooter className="px-4 mt-4">
          <Button
            className="w-full"
            onClick={handleAdd}
            disabled={selectedIds.size === 0 || addMutation.isPending}
          >
            {addMutation.isPending
              ? 'Adding…'
              : `Add to ${selectedIds.size} watchlist${selectedIds.size !== 1 ? 's' : ''}`}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
