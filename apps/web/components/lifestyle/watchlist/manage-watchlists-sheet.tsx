'use client'

import type { WatchlistListItem } from '@repo/api-client'
import { ApiError, watchlistApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@repo/ui/components/sheet'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ShareWatchlistButton } from './share-watchlist-sheet'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ManageWatchlistsSheet({ open, onOpenChange }: Props) {
  const queryClient = useQueryClient()
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [newListName, setNewListName] = useState('')
  const [showCreate, setShowCreate] = useState(false)

  const { data: lists = [], isLoading } = useQuery({
    queryKey: ['watchlist', 'lists'],
    queryFn: watchlistApi.getLists,
    enabled: open
  })

  const createMutation = useMutation({
    mutationFn: (name: string) => watchlistApi.createList(name),
    onSuccess: (newList) => {
      queryClient.setQueryData<WatchlistListItem[]>(['watchlist', 'lists'], (prev = []) => [
        ...prev,
        newList
      ])
      setNewListName('')
      setShowCreate(false)
      toast.success(`Created "${newList.name}"`)
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create watchlist')
    }
  })

  const renameMutation = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => watchlistApi.renameList(id, name),
    onSuccess: (updated) => {
      queryClient.setQueryData<WatchlistListItem[]>(['watchlist', 'lists'], (prev = []) =>
        prev.map((w) => (w.id === updated.id ? { ...w, name: updated.name } : w))
      )
      // also invalidate info query used by share button
      queryClient.invalidateQueries({ queryKey: ['watchlist', 'info'] })
      setRenamingId(null)
      toast.success('Renamed')
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to rename')
    }
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => watchlistApi.deleteList(id),
    onSuccess: (_, id) => {
      queryClient.setQueryData<WatchlistListItem[]>(['watchlist', 'lists'], (prev = []) =>
        prev.filter((w) => w.id !== id)
      )
      queryClient.invalidateQueries({ queryKey: ['watchlist', 'paginated'] })
      queryClient.invalidateQueries({ queryKey: ['watchlist', 'keys'] })
      toast.success('Watchlist deleted')
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to delete')
    }
  })

  const startRename = (list: WatchlistListItem) => {
    setRenamingId(list.id)
    setRenameValue(list.name)
  }

  const commitRename = (id: string) => {
    const name = renameValue.trim()
    if (!name) return
    renameMutation.mutate({ id, name })
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex flex-col">
        <SheetHeader>
          <SheetTitle>My Watchlists</SheetTitle>
          <p className="text-sm text-muted-foreground">Create, rename, or delete watchlists.</p>
        </SheetHeader>

        <div className="flex flex-col gap-2 px-4 mt-2 flex-1 overflow-y-auto">
          {isLoading ? (
            <p className="text-sm text-muted-foreground py-4">Loading…</p>
          ) : (
            lists.map((list) => (
              <div key={list.id} className="flex items-center gap-2 rounded-md border px-3 py-2.5">
                {renamingId === list.id ? (
                  <>
                    <Input
                      className="h-7 flex-1 text-sm"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename(list.id)
                        if (e.key === 'Escape') setRenamingId(null)
                      }}
                      autoFocus
                      disabled={renameMutation.isPending}
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7"
                      onClick={() => commitRename(list.id)}
                      disabled={!renameValue.trim() || renameMutation.isPending}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7"
                      onClick={() => setRenamingId(null)}
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 text-sm font-medium truncate">{list.name}</span>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {list.totalItems} items
                    </span>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 shrink-0"
                      onClick={() => startRename(list)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <ShareWatchlistButton
                      watchlistId={list.id}
                      watchlistName={list.name}
                      iconOnly
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-destructive hover:text-destructive shrink-0"
                      onClick={() => deleteMutation.mutate(list.id)}
                      disabled={deleteMutation.isPending && deleteMutation.variables === list.id}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </>
                )}
              </div>
            ))
          )}

          {showCreate ? (
            <div className="flex gap-2 mt-1">
              <Input
                placeholder="Watchlist name"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newListName.trim())
                    createMutation.mutate(newListName.trim())
                  if (e.key === 'Escape') {
                    setShowCreate(false)
                    setNewListName('')
                  }
                }}
                autoFocus
                disabled={createMutation.isPending}
              />
              <Button
                size="sm"
                onClick={() => createMutation.mutate(newListName.trim())}
                disabled={!newListName.trim() || createMutation.isPending}
              >
                {createMutation.isPending ? 'Creating…' : 'Create'}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setShowCreate(false)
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
              onClick={() => setShowCreate(true)}
            >
              <Plus className="h-4 w-4" />
              New watchlist
            </button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
