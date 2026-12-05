'use client'

import type {
  AddToWatchlistInput,
  PaginatedWatchlistDetail,
  WatchItemStatus,
  WatchlistKey
} from '@repo/api-client'
import { ApiError, watchlistApi } from '@repo/api-client'
import {
  type InfiniteData,
  type QueryClient,
  useMutation,
  useQueryClient
} from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import type { WatchlistFilters } from './watchlist-filters'
import { STATUS_LABELS, type TitleRef, titleKey, watchlistQueryKeys } from './watchlist-keys'

type ItemsCache = InfiniteData<PaginatedWatchlistDetail>
/** Only the prefix is needed to patch the list cache across search terms. */
type ItemsQueryKey = readonly [
  string,
  string,
  string | null,
  WatchlistFilters | undefined,
  ...unknown[]
]

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback
}

function plural(n: number, noun: string): string {
  return `${n} ${noun}${n === 1 ? '' : 's'}`
}

// ── Cache patching ──────────────────────────────────────────────────────────
// Every grid the user has visited stays in the cache, so a write has to say
// exactly which of them it touches. Patching indiscriminately is what used to
// corrupt the item counts of lists that had nothing to do with the change.

interface ItemsSnapshot {
  items: [ItemsQueryKey, ItemsCache | undefined][]
  keys: WatchlistKey[] | undefined
}

function snapshot(qc: QueryClient): ItemsSnapshot {
  return {
    items: qc.getQueriesData<ItemsCache>({
      queryKey: watchlistQueryKeys.items
    }) as ItemsSnapshot['items'],
    keys: qc.getQueryData<WatchlistKey[]>(watchlistQueryKeys.keys)
  }
}

function restore(qc: QueryClient, snap: ItemsSnapshot) {
  for (const [key, data] of snap.items) qc.setQueryData(key, data)
  qc.setQueryData(watchlistQueryKeys.keys, snap.keys)
}

/**
 * Walks every cached own-list grid, handing the patch the list id and the
 * filters it was fetched with. `affectedListIds` of `null` means every list.
 */
function patchItemQueries(
  qc: QueryClient,
  affectedListIds: Set<string> | null,
  patch: (cache: ItemsCache, filters: WatchlistFilters | undefined) => ItemsCache
) {
  for (const [key, data] of qc.getQueriesData<ItemsCache>({ queryKey: watchlistQueryKeys.items })) {
    if (!data) continue
    const [, , listId, filters] = key as unknown as ItemsQueryKey
    if (affectedListIds && (!listId || !affectedListIds.has(listId))) continue
    qc.setQueryData(key, patch(data, filters))
  }
}

/**
 * `total` and `statusCounts` are repeated on every page of an infinite query,
 * so a delta has to be applied to all of them to stay self-consistent.
 */
function shiftCounts(
  cache: ItemsCache,
  pages: PaginatedWatchlistDetail[],
  totalDelta: number,
  wantDelta: number,
  watchedDelta: number
): ItemsCache {
  if (totalDelta === 0 && wantDelta === 0 && watchedDelta === 0) return { ...cache, pages }
  return {
    ...cache,
    pages: pages.map((page) => ({
      ...page,
      total: Math.max(0, page.total + totalDelta),
      statusCounts: {
        wantToWatch: Math.max(0, (page.statusCounts?.wantToWatch ?? 0) + wantDelta),
        watched: Math.max(0, (page.statusCounts?.watched ?? 0) + watchedDelta)
      }
    }))
  }
}

function applyStatusToCache(
  cache: ItemsCache,
  filters: WatchlistFilters | undefined,
  keys: Set<string>,
  status: WatchItemStatus
): ItemsCache {
  let changed = 0
  let dropped = 0

  const pages = cache.pages.map((page) => {
    const items: PaginatedWatchlistDetail['items'] = []
    for (const item of page.items) {
      if (!keys.has(titleKey(item)) || item.status === status) {
        items.push(item)
        continue
      }
      changed++
      // A status filter is showing the other bucket, so the card leaves the grid
      // instead of sitting there contradicting the filter.
      if (filters?.status && filters.status !== status) {
        dropped++
        continue
      }
      items.push({ ...item, status })
    }
    return { ...page, items }
  })

  const toWatched = status === 'WATCHED'
  return shiftCounts(
    cache,
    pages,
    -dropped,
    toWatched ? -changed : changed,
    toWatched ? changed : -changed
  )
}

function applyRemovalToCache(cache: ItemsCache, keys: Set<string>): ItemsCache {
  let removedWant = 0
  let removedWatched = 0

  const pages = cache.pages.map((page) => ({
    ...page,
    items: page.items.filter((item) => {
      if (!keys.has(titleKey(item))) return true
      if (item.status === 'WATCHED') removedWatched++
      else removedWant++
      return false
    })
  }))

  const removed = removedWant + removedWatched
  if (removed === 0) return cache
  return shiftCounts(cache, pages, -removed, -removedWant, -removedWatched)
}

function patchKeysStatus(qc: QueryClient, keys: Set<string>, status: WatchItemStatus) {
  qc.setQueryData<WatchlistKey[]>(watchlistQueryKeys.keys, (prev = []) =>
    prev.map((k) => (keys.has(titleKey(k)) ? { ...k, status } : k))
  )
}

/** Drops one list from each title's membership, and the title once no list holds it. */
function patchKeysRemoval(qc: QueryClient, keys: Set<string>, listId: string | null) {
  qc.setQueryData<WatchlistKey[]>(watchlistQueryKeys.keys, (prev = []) =>
    prev.flatMap((k) => {
      if (!keys.has(titleKey(k))) return [k]
      if (!listId) return []
      const listIds = k.listIds.filter((id) => id !== listId)
      return listIds.length ? [{ ...k, listIds }] : []
    })
  )
}

// ── Hook ────────────────────────────────────────────────────────────────────

export interface WatchlistActions {
  /** Moves titles between watch states. The state is per title, across all lists. */
  setStatus: (items: AddToWatchlistInput[], status: WatchItemStatus) => void
  /** Makes `watchlistIds` the exact set of lists holding the title. */
  setLists: (item: AddToWatchlistInput, watchlistIds: string[], status?: WatchItemStatus) => void
  /** Copies titles into more lists without removing them from any. */
  addToLists: (items: AddToWatchlistInput[], watchlistIds: string[]) => void
  isAddingToLists: boolean
  /** Removes titles from one list, leaving the user's other lists alone. */
  removeFromList: (
    items: AddToWatchlistInput[],
    listId: string,
    listName: string,
    listIdsByKey: Map<string, string[]>
  ) => void
  /** Removes titles from every list the user owns. */
  removeEverywhere: (items: AddToWatchlistInput[], listIdsByKey: Map<string, string[]>) => void
  /** True while a write touching this title is in flight. */
  isPending: (key: string) => boolean
  isSettingLists: boolean
}

export function useWatchlistActions(): WatchlistActions {
  const qc = useQueryClient()

  const invalidateAll = useCallback(() => {
    qc.invalidateQueries({ queryKey: watchlistQueryKeys.keys })
    qc.invalidateQueries({ queryKey: watchlistQueryKeys.lists })
    qc.invalidateQueries({ queryKey: watchlistQueryKeys.items })
  }, [qc])

  const statusMutation = useMutation({
    mutationFn: ({ items, status }: { items: AddToWatchlistInput[]; status: WatchItemStatus }) =>
      watchlistApi.bulkUpdateStatus(
        items.map(({ tmdbId, mediaType }) => ({ tmdbId, mediaType })),
        status
      ),
    onMutate: async ({ items, status }) => {
      await qc.cancelQueries({ queryKey: watchlistQueryKeys.items })
      await qc.cancelQueries({ queryKey: watchlistQueryKeys.keys })
      const snap = snapshot(qc)
      const keys = new Set(items.map(titleKey))
      patchKeysStatus(qc, keys, status)
      // Status belongs to the title, so every list showing it moves together.
      patchItemQueries(qc, null, (cache, filters) =>
        applyStatusToCache(cache, filters, keys, status)
      )
      return snap
    },
    onError: (err, _vars, snap) => {
      if (snap) restore(qc, snap)
      toast.error(errorMessage(err, 'Failed to update status'))
    },
    onSuccess: ({ updated }, { items, status }) => {
      const label = STATUS_LABELS[status].toLowerCase()
      if (updated === 0) {
        toast.info(`Already marked as ${label}`)
        return
      }
      toast.success(
        items.length === 1
          ? `"${items[0]?.title}" marked as ${label}`
          : `${plural(updated, 'title')} marked as ${label}`
      )
    },
    onSettled: invalidateAll
  })

  const listsMutation = useMutation({
    mutationFn: ({
      item,
      watchlistIds,
      status
    }: {
      item: AddToWatchlistInput
      watchlistIds: string[]
      status?: WatchItemStatus
    }) => watchlistApi.setItemLists({ ...item, status: status ?? item.status, watchlistIds }),
    onSuccess: (rows, { item, watchlistIds }) => {
      const key = titleKey(item)
      qc.setQueryData<WatchlistKey[]>(watchlistQueryKeys.keys, (prev = []) => {
        const rest = prev.filter((k) => titleKey(k) !== key)
        const first = rows[0]
        if (!first) return rest
        return [
          ...rest,
          {
            tmdbId: first.tmdbId,
            mediaType: first.mediaType,
            status: first.status,
            listIds: rows.map((r) => r.watchlistId)
          }
        ]
      })
      if (watchlistIds.length === 0) {
        toast.success(`Removed "${item.title}" from your watchlist`)
      } else {
        toast.success(`"${item.title}" saved to ${plural(watchlistIds.length, 'list')}`)
      }
    },
    onError: (err) => toast.error(errorMessage(err, 'Failed to update lists')),
    onSettled: invalidateAll
  })

  const addToListsMutation = useMutation({
    mutationFn: ({
      items,
      watchlistIds
    }: {
      items: AddToWatchlistInput[]
      watchlistIds: string[]
    }) => Promise.all(items.map((item) => watchlistApi.add({ ...item, watchlistIds }))),
    onSuccess: (_rows, { items, watchlistIds }) => {
      toast.success(
        `Added ${plural(items.length, 'title')} to ${plural(watchlistIds.length, 'list')}`
      )
    },
    onError: (err) => toast.error(errorMessage(err, 'Failed to add to lists')),
    onSettled: invalidateAll
  })

  const removeMutation = useMutation({
    mutationFn: ({ items, listId }: { items: AddToWatchlistInput[]; listId: string | null }) =>
      watchlistApi.bulkRemove(
        items.map(({ tmdbId, mediaType }) => ({ tmdbId, mediaType })),
        listId ?? undefined
      ),
    onMutate: async ({ items, listId }) => {
      await qc.cancelQueries({ queryKey: watchlistQueryKeys.items })
      await qc.cancelQueries({ queryKey: watchlistQueryKeys.keys })
      const snap = snapshot(qc)
      const keys = new Set(items.map(titleKey))
      patchKeysRemoval(qc, keys, listId)
      // Only the list the user removed from loses the cards. Scoping this is
      // what keeps the other lists' counts honest.
      patchItemQueries(qc, listId ? new Set([listId]) : null, (cache) =>
        applyRemovalToCache(cache, keys)
      )
      return snap
    },
    onError: (err, _vars, snap) => {
      if (snap) restore(qc, snap)
      toast.error(errorMessage(err, 'Failed to remove'))
    },
    onSettled: invalidateAll
  })

  const setStatus = useCallback(
    (items: AddToWatchlistInput[], status: WatchItemStatus) => {
      if (items.length === 0) return
      statusMutation.mutate({ items, status })
    },
    [statusMutation]
  )

  const setLists = useCallback(
    (item: AddToWatchlistInput, watchlistIds: string[], status?: WatchItemStatus) =>
      listsMutation.mutate({ item, watchlistIds, status }),
    [listsMutation]
  )

  const addToLists = useCallback(
    (items: AddToWatchlistInput[], watchlistIds: string[]) => {
      if (items.length === 0 || watchlistIds.length === 0) return
      addToListsMutation.mutate({ items, watchlistIds })
    },
    [addToListsMutation]
  )

  /** Puts the titles back exactly where they were, for the toast's undo action. */
  const restoreItems = useCallback(
    async (items: AddToWatchlistInput[], listIdsByKey: Map<string, string[]>) => {
      try {
        await Promise.all(
          items.map((item) => {
            const listIds = listIdsByKey.get(titleKey(item)) ?? []
            if (listIds.length === 0) return Promise.resolve()
            return watchlistApi.setItemLists({ ...item, watchlistIds: listIds })
          })
        )
        toast.success('Restored')
      } catch (err) {
        toast.error(errorMessage(err, 'Could not restore'))
      } finally {
        invalidateAll()
      }
    },
    [invalidateAll]
  )

  const removeFromList = useCallback(
    (
      items: AddToWatchlistInput[],
      listId: string,
      listName: string,
      listIdsByKey: Map<string, string[]>
    ) => {
      if (items.length === 0) return
      // The full prior membership, not just this list: undo replaces the whole
      // set, so restoring `[listId]` alone would evict the title from the other
      // lists it was quietly sitting in.
      const previous = new Map(
        items.map((item) => {
          const key = titleKey(item)
          const before = listIdsByKey.get(key) ?? []
          return [key, before.includes(listId) ? [...before] : [...before, listId]]
        })
      )
      removeMutation.mutate(
        { items, listId },
        {
          onSuccess: () => {
            toast.success(
              items.length === 1
                ? `Removed "${items[0]?.title}" from ${listName}`
                : `Removed ${plural(items.length, 'title')} from ${listName}`,
              { action: { label: 'Undo', onClick: () => restoreItems(items, previous) } }
            )
          }
        }
      )
    },
    [removeMutation, restoreItems]
  )

  const removeEverywhere = useCallback(
    (items: AddToWatchlistInput[], listIdsByKey: Map<string, string[]>) => {
      if (items.length === 0) return
      // Snapshot membership before the mutation clears it, so undo can rebuild it.
      const previous = new Map(
        items.map((item) => [titleKey(item), [...(listIdsByKey.get(titleKey(item)) ?? [])]])
      )
      removeMutation.mutate(
        { items, listId: null },
        {
          onSuccess: () => {
            toast.success(
              items.length === 1
                ? `Removed "${items[0]?.title}" from your watchlist`
                : `Removed ${plural(items.length, 'title')} from your watchlist`,
              { action: { label: 'Undo', onClick: () => restoreItems(items, previous) } }
            )
          }
        }
      )
    },
    [removeMutation, restoreItems]
  )

  const pendingKeys = useMemo(() => {
    const keys = new Set<string>()
    if (statusMutation.isPending) {
      for (const item of statusMutation.variables?.items ?? []) keys.add(titleKey(item))
    }
    if (removeMutation.isPending) {
      for (const item of removeMutation.variables?.items ?? []) keys.add(titleKey(item))
    }
    if (listsMutation.isPending && listsMutation.variables) {
      keys.add(titleKey(listsMutation.variables.item))
    }
    if (addToListsMutation.isPending) {
      for (const item of addToListsMutation.variables?.items ?? []) keys.add(titleKey(item))
    }
    return keys
  }, [
    statusMutation.isPending,
    statusMutation.variables,
    removeMutation.isPending,
    removeMutation.variables,
    listsMutation.isPending,
    listsMutation.variables,
    addToListsMutation.isPending,
    addToListsMutation.variables
  ])

  const isPending = useCallback((key: string) => pendingKeys.has(key), [pendingKeys])

  return {
    setStatus,
    setLists,
    addToLists,
    removeFromList,
    removeEverywhere,
    isPending,
    isSettingLists: listsMutation.isPending,
    isAddingToLists: addToListsMutation.isPending
  }
}

export type { TitleRef }
