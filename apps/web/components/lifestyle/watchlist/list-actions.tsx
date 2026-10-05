'use client'

import type { WatchItemStatus, WatchlistKey, WatchlistListItem } from '@repo/api-client'
import { ApiError, watchlistApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@repo/ui/components/dropdown-menu'
import { Input } from '@repo/ui/components/input'
import { Label } from '@repo/ui/components/label'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@repo/ui/components/sheet'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Bookmark, Eye, ListChecks, Pencil, Share2, Trash2 } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmSheet } from './confirm-sheet'
import { ShareWatchlistSheet } from './share-watchlist-sheet'
import { watchlistQueryKeys } from './watchlist-keys'

interface Props {
  list: WatchlistListItem
  onDeleted: (deletedId: string) => void
}

function apiMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback
}

/** Titles in the list grouped by the status they had before a bulk change. */
type StatusSnapshot = Map<WatchItemStatus, { tmdbId: number; mediaType: string }[]>

/**
 * Every per-list action hangs off the list the user is looking at. Sharing used
 * to sit in the page header and always targeted the oldest list regardless of
 * which one was open.
 */
export function ListActionsMenu({ list, onDeleted }: Props) {
  const queryClient = useQueryClient()
  const [renameOpen, setRenameOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [name, setName] = useState(list.name)
  const renameInputId = useId()

  useEffect(() => {
    if (renameOpen) setName(list.name)
  }, [renameOpen, list.name])

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: watchlistQueryKeys.lists })
    queryClient.invalidateQueries({ queryKey: watchlistQueryKeys.items })
    queryClient.invalidateQueries({ queryKey: watchlistQueryKeys.keys })
  }

  const renameMutation = useMutation({
    mutationFn: (next: string) => watchlistApi.renameList(list.id, next),
    onSuccess: (updated) => {
      queryClient.setQueryData<WatchlistListItem[]>(watchlistQueryKeys.lists, (prev = []) =>
        // Only the name: the rename response carries placeholder counts.
        prev.map((w) => (w.id === updated.id ? { ...w, name: updated.name } : w))
      )
      setRenameOpen(false)
      toast.success('List renamed')
    },
    onError: (err) => toast.error(apiMessage(err, 'Failed to rename'))
  })

  const deleteMutation = useMutation({
    mutationFn: () => watchlistApi.deleteList(list.id),
    onSuccess: () => {
      queryClient.setQueryData<WatchlistListItem[]>(watchlistQueryKeys.lists, (prev = []) =>
        prev.filter((w) => w.id !== list.id)
      )
      queryClient.removeQueries({ queryKey: [...watchlistQueryKeys.items, list.id] })
      setDeleteOpen(false)
      onDeleted(list.id)
      invalidate()
      toast.success(`Deleted "${list.name}"`)
    },
    onError: (err) => toast.error(apiMessage(err, 'Failed to delete list'))
  })

  const restoreStatuses = async (previous: StatusSnapshot) => {
    try {
      await Promise.all(
        [...previous].map(([status, refs]) => watchlistApi.bulkUpdateStatus(refs, status))
      )
      toast.success('Restored')
    } catch (err) {
      toast.error(apiMessage(err, 'Could not restore'))
    } finally {
      invalidate()
    }
  }

  const markAllMutation = useMutation({
    mutationFn: async (status: WatchItemStatus) => {
      // Snapshot every title's status in this list first, so the toast can undo
      // exactly what changed rather than flipping everything back.
      const keys = await queryClient.fetchQuery({
        queryKey: watchlistQueryKeys.keys,
        queryFn: watchlistApi.getWatchlistKeys,
        staleTime: 0
      })
      const previous: StatusSnapshot = new Map()
      for (const k of keys as WatchlistKey[]) {
        if (!k.listIds.includes(list.id) || k.status === status) continue
        const group = previous.get(k.status) ?? []
        group.push({ tmdbId: k.tmdbId, mediaType: k.mediaType })
        previous.set(k.status, group)
      }
      const result = await watchlistApi.setListStatus(list.id, status)
      return { ...result, previous }
    },
    onSuccess: ({ updated, previous }, status) => {
      invalidate()
      const label = status === 'WATCHED' ? 'watched' : 'want to watch'
      if (updated === 0) {
        toast.info(`Everything in "${list.name}" was already ${label}`)
        return
      }
      toast.success(`Marked ${updated} title${updated === 1 ? '' : 's'} as ${label}`, {
        action:
          previous.size > 0
            ? { label: 'Undo', onClick: () => restoreStatuses(previous) }
            : undefined
      })
    },
    onError: (err) => toast.error(apiMessage(err, 'Failed to update list'))
  })

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
            <ListChecks className="h-3.5 w-3.5" />
            List actions
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel className="truncate">{list.name}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setRenameOpen(true)}>
            <Pencil className="h-3.5 w-3.5" />
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setShareOpen(true)}>
            <Share2 className="h-3.5 w-3.5" />
            Share
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={list.totalItems === 0 || markAllMutation.isPending}
            onClick={() => markAllMutation.mutate('WATCHED')}
          >
            <Eye className="h-3.5 w-3.5" />
            Mark all as watched
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={list.totalItems === 0 || markAllMutation.isPending}
            onClick={() => markAllMutation.mutate('WANT_TO_WATCH')}
          >
            <Bookmark className="h-3.5 w-3.5" />
            Mark all as want to watch
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-3.5 w-3.5" />
            Delete list
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Sheet open={renameOpen} onOpenChange={setRenameOpen}>
        <SheetContent side="bottom" className="mx-auto max-w-md rounded-t-xl pb-6">
          <SheetHeader>
            <SheetTitle>Rename list</SheetTitle>
            <SheetDescription>The new name shows everywhere this list appears.</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-2 px-4">
            <Label htmlFor={renameInputId}>List name</Label>
            <Input
              id={renameInputId}
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && name.trim()) renameMutation.mutate(name.trim())
              }}
              disabled={renameMutation.isPending}
            />
          </div>
          <SheetFooter className="flex-row gap-2 px-4">
            <Button variant="outline" className="flex-1" onClick={() => setRenameOpen(false)}>
              Cancel
            </Button>
            <Button
              className="flex-1"
              disabled={!name.trim() || name.trim() === list.name || renameMutation.isPending}
              onClick={() => renameMutation.mutate(name.trim())}
            >
              {renameMutation.isPending ? 'Saving…' : 'Save'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <ConfirmSheet
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete "${list.name}"?`}
        description={
          list.totalItems === 0
            ? 'This list is empty. Deleting it cannot be undone.'
            : `The ${list.totalItems} title${list.totalItems === 1 ? '' : 's'} in this list will be removed with it. Titles you also keep in other lists stay there. This cannot be undone.`
        }
        confirmLabel="Delete list"
        destructive
        isPending={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate()}
      />

      <ShareWatchlistSheet
        open={shareOpen}
        onOpenChange={setShareOpen}
        watchlistId={list.id}
        watchlistName={list.name}
      />
    </>
  )
}
