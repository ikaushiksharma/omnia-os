'use client'

import type {
  AddToWatchlistInput,
  MediaItem,
  WatchlistItem,
  WatchlistKey,
  WatchlistListItem
} from '@repo/api-client'
import { ApiError, watchlistApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import { TooltipProvider } from '@repo/ui/components/tooltip'
import { cn } from '@repo/ui/lib/utils'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Compass, Library, Loader2, Search, Users, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmSheet } from './confirm-sheet'
import { ItemListsSheet } from './item-lists-sheet'
import { ListActionsMenu } from './list-actions'
import { ListRail } from './list-rail'
import { type CardMedia, CardSkeletons, MediaCard } from './media-card'
import { BulkAddToListsSheet, SelectionToolbar } from './selection-toolbar'
import { SharedWatchlistSection } from './shared-watchlist-section'
import { useWatchlistActions } from './use-watchlist-actions'
import { VirtualizedWatchlistGrid } from './virtualized-watchlist-grid'
import {
  DEFAULT_FILTERS,
  hasActiveFilters,
  StatusFilter,
  type WatchlistFilters,
  WatchlistFiltersBar
} from './watchlist-filters'
import {
  mediaItemToInput,
  titleKey,
  watchlistItemToInput,
  watchlistQueryKeys
} from './watchlist-keys'

type Section = 'library' | 'discover' | 'shared'

const SECTIONS: { key: Section; label: string; icon: typeof Library }[] = [
  { key: 'library', label: 'My lists', icon: Library },
  { key: 'discover', label: 'Discover', icon: Compass },
  { key: 'shared', label: 'Shared with me', icon: Users }
]

const SEARCH_DEBOUNCE_MS = 350

function mediaItemToCard(item: MediaItem): CardMedia {
  return {
    id: item.id,
    mediaType: item.mediaType,
    title: item.title,
    overview: item.overview,
    posterUrl: item.posterUrl,
    releaseDate: item.releaseDate,
    voteAverage: item.voteAverage
  }
}

function watchlistItemToCard(item: WatchlistItem): CardMedia {
  return {
    id: item.tmdbId,
    mediaType: item.mediaType,
    title: item.title,
    overview: item.overview,
    posterUrl: item.posterUrl,
    releaseDate: item.releaseDate,
    voteAverage: item.voteAverage
  }
}

function EmptyState({
  emoji,
  title,
  body,
  action
}: {
  emoji: string
  title: string
  body: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <span className="mb-4 text-4xl">{emoji}</span>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function WatchlistView() {
  const queryClient = useQueryClient()
  const actions = useWatchlistActions()

  const [section, setSection] = useState<Section>('library')
  const [selectedListId, setSelectedListId] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [libraryFilters, setLibraryFilters] = useState<WatchlistFilters>(DEFAULT_FILTERS)
  const [sharedFilters, setSharedFilters] = useState<WatchlistFilters>(DEFAULT_FILTERS)
  const [selection, setSelection] = useState<Map<string, WatchlistItem>>(new Map())
  const [sheetItem, setSheetItem] = useState<AddToWatchlistInput | null>(null)
  const [bulkAddOpen, setBulkAddOpen] = useState(false)
  const [bulkRemoveAllOpen, setBulkRemoveAllOpen] = useState(false)

  // Typing searches on its own; the button is only there for the impatient.
  useEffect(() => {
    const id = setTimeout(() => setSearchQuery(searchInput.trim()), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(id)
  }, [searchInput])

  // ── Queries ───────────────────────────────────────────────────────────────

  const { data: lists = [], isLoading: loadingLists } = useQuery({
    queryKey: watchlistQueryKeys.lists,
    queryFn: watchlistApi.getLists
  })

  const { data: watchlistKeys = [] } = useQuery({
    queryKey: watchlistQueryKeys.keys,
    queryFn: watchlistApi.getWatchlistKeys
  })

  // Falling back to the first list is what keeps the page from going blank when
  // the list that was open gets deleted or renamed away.
  const activeList: WatchlistListItem | null = useMemo(
    () => lists.find((l) => l.id === selectedListId) ?? lists[0] ?? null,
    [lists, selectedListId]
  )
  const activeListId = activeList?.id ?? null

  const { data: trendingItems = [], isLoading: loadingTrending } = useQuery({
    queryKey: watchlistQueryKeys.trending,
    queryFn: watchlistApi.getTrending,
    staleTime: 1000 * 60 * 60 * 24,
    enabled: section === 'discover'
  })

  const {
    data: watchlistData,
    isLoading: loadingWatchlist,
    isFetchingNextPage,
    fetchNextPage,
    hasNextPage
  } = useInfiniteQuery({
    queryKey: [...watchlistQueryKeys.items, activeListId, libraryFilters],
    queryFn: ({ pageParam }) =>
      watchlistApi.getById(activeListId as string, {
        page: pageParam as number,
        limit: 20,
        sortBy: libraryFilters.sortBy,
        order: libraryFilters.order,
        genres: libraryFilters.genres.length ? libraryFilters.genres : undefined,
        mediaType: libraryFilters.mediaType,
        status: libraryFilters.status
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.hasNextPage ? lastPage.page + 1 : undefined),
    enabled: section === 'library' && !!activeListId
  })

  const watchlistItems = useMemo(
    () => watchlistData?.pages.flatMap((p) => p.items) ?? [],
    [watchlistData]
  )
  const watchlistTotal = watchlistData?.pages[0]?.total ?? 0
  const statusCounts = watchlistData?.pages[0]?.statusCounts
  const listHasAnyItems = (statusCounts?.wantToWatch ?? 0) + (statusCounts?.watched ?? 0) > 0

  const { data: sharedWatchlists = [], isLoading: loadingShared } = useQuery({
    queryKey: watchlistQueryKeys.shared,
    queryFn: watchlistApi.getShared,
    enabled: section === 'shared'
  })

  const { data: searchData, isFetching: loadingSearch } = useQuery({
    queryKey: watchlistQueryKeys.search(searchQuery),
    queryFn: () => watchlistApi.search(searchQuery),
    enabled: section === 'discover' && searchQuery.length > 0
  })
  const searchResults = searchData?.results ?? []

  const createListMutation = useMutation({
    mutationFn: (name: string) => watchlistApi.createList(name),
    onSuccess: (newList) => {
      queryClient.setQueryData<WatchlistListItem[]>(watchlistQueryKeys.lists, (prev = []) => [
        ...prev,
        newList
      ])
      setSelectedListId(newList.id)
      toast.success(`Created "${newList.name}"`)
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create list')
    }
  })

  // ── Derived lookups ───────────────────────────────────────────────────────

  const statusByKey = useMemo(() => {
    const map = new Map<string, WatchlistKey['status']>()
    for (const k of watchlistKeys) map.set(titleKey(k), k.status)
    return map
  }, [watchlistKeys])

  const listIdsByKey = useMemo(() => {
    const map = new Map<string, string[]>()
    for (const k of watchlistKeys) map.set(titleKey(k), k.listIds)
    return map
  }, [watchlistKeys])

  const listNameById = useMemo(() => {
    const map = new Map<string, string>()
    for (const list of lists) map.set(list.id, list.name)
    return map
  }, [lists])

  const selectedItems = useMemo(() => [...selection.values()], [selection])
  const selectedInputs = useMemo(() => selectedItems.map(watchlistItemToInput), [selectedItems])

  const clearSelection = useCallback(() => setSelection(new Map()), [])

  // A selection made in one list, or under one filter, means nothing in the next.
  const handleSelectList = useCallback((id: string) => {
    setSelectedListId(id)
    setSelection(new Map())
  }, [])

  const handleListDeleted = useCallback((deletedId: string) => {
    setSelection(new Map())
    setSelectedListId((prev) => (prev === deletedId ? null : prev))
  }, [])

  const handleFiltersChange = useCallback((next: WatchlistFilters) => {
    setLibraryFilters(next)
    setSelection(new Map())
  }, [])

  // ── Card wiring ───────────────────────────────────────────────────────────

  const openListsSheet = useCallback((input: AddToWatchlistInput) => setSheetItem(input), [])

  const sheetKey = sheetItem ? titleKey(sheetItem) : null
  const sheetListIds = useMemo(
    () => (sheetKey ? (listIdsByKey.get(sheetKey) ?? []) : []),
    [sheetKey, listIdsByKey]
  )
  const sheetStatus = sheetKey ? (statusByKey.get(sheetKey) ?? null) : null

  const renderCard = useCallback(
    (
      media: CardMedia,
      input: AddToWatchlistInput,
      options?: { listContext?: WatchlistListItem; item?: WatchlistItem }
    ) => {
      const key = titleKey(input)
      const listIds = listIdsByKey.get(key) ?? []
      const listContext = options?.listContext
      const selectableItem = options?.item

      return (
        <MediaCard
          item={media}
          status={statusByKey.get(key) ?? null}
          listCount={listIds.length}
          listNames={listIds.map((id) => listNameById.get(id) ?? 'a list')}
          isPending={actions.isPending(key)}
          onSave={() => openListsSheet(input)}
          onEditLists={() => openListsSheet(input)}
          onSetStatus={(status) => actions.setStatus([input], status)}
          onRemoveFromList={
            listContext
              ? () =>
                  actions.removeFromList(
                    [input],
                    listContext.id,
                    `"${listContext.name}"`,
                    listIdsByKey
                  )
              : undefined
          }
          removeFromListLabel={listContext ? `"${listContext.name}"` : undefined}
          onRemoveEverywhere={() => actions.removeEverywhere([input], listIdsByKey)}
          selectable={!!selectableItem}
          selected={selection.has(key)}
          onSelectedChange={
            selectableItem
              ? (next) =>
                  setSelection((prev) => {
                    const map = new Map(prev)
                    if (next) map.set(key, selectableItem)
                    else map.delete(key)
                    return map
                  })
              : undefined
          }
        />
      )
    },
    [actions, listIdsByKey, listNameById, openListsSheet, selection, statusByKey]
  )

  const renderDiscoveryCard = useCallback(
    (item: MediaItem) => renderCard(mediaItemToCard(item), mediaItemToInput(item)),
    [renderCard]
  )

  const renderLibraryCard = useCallback(
    (item: WatchlistItem) =>
      renderCard(watchlistItemToCard(item), watchlistItemToInput(item), {
        listContext: activeList ?? undefined,
        item
      }),
    [renderCard, activeList]
  )

  const renderSharedCard = useCallback(
    (item: WatchlistItem) => {
      // The row belongs to the list's owner, so the card must show the viewer's
      // own state for the title rather than the owner's.
      const input = watchlistItemToInput(item)
      const key = titleKey(input)
      return renderCard(watchlistItemToCard(item), {
        ...input,
        status: statusByKey.get(key) ?? undefined
      })
    },
    [renderCard, statusByKey]
  )

  // ── Render ────────────────────────────────────────────────────────────────

  const isSearching = section === 'discover' && searchQuery.length > 0

  return (
    <TooltipProvider disableHoverableContent>
      <div className="mx-auto max-w-7xl px-2 py-6 sm:px-4 md:px-8">
        <div className="mb-5 flex flex-col gap-1">
          <h2 className="text-2xl font-bold tracking-tight">Watchlist</h2>
          <p className="text-sm text-muted-foreground">
            Keep track of what you want to watch and what you have seen. A title&apos;s status is
            shared across every list it is in.
          </p>
        </div>

        {/* Section switcher */}
        <div className="mb-5 inline-flex items-center gap-1 rounded-lg bg-muted p-1">
          {SECTIONS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setSection(key)
                clearSelection()
              }}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                section === key
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className={key === 'shared' ? 'hidden sm:inline' : ''}>{label}</span>
              {key === 'shared' && <span className="sm:hidden">Shared</span>}
            </button>
          ))}
        </div>

        {/* ── Discover ─────────────────────────────────────────────────────── */}
        {section === 'discover' && (
          <>
            <div className="relative mb-6 max-w-lg">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search movies & TV shows…"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-9 pr-9 shadow-sm"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {loadingSearch ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <X className="h-4 w-4" />
                  )}
                </button>
              )}
            </div>

            <div className="mb-4 flex items-center gap-2">
              <h3 className="text-sm font-semibold">
                {isSearching ? `Results for "${searchQuery}"` : 'Trending this week'}
              </h3>
              {isSearching && (
                <span className="text-xs text-muted-foreground tabular-nums">
                  {searchResults.length}
                </span>
              )}
            </div>

            {(isSearching ? loadingSearch && searchResults.length === 0 : loadingTrending) ? (
              <CardSkeletons />
            ) : isSearching ? (
              searchResults.length === 0 ? (
                <EmptyState
                  emoji="🔍"
                  title="No results found"
                  body="No movies or TV shows matched that search. Try a different term."
                />
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                  {searchResults.map((item) => (
                    <div key={`${item.id}-${item.mediaType}`}>{renderDiscoveryCard(item)}</div>
                  ))}
                </div>
              )
            ) : trendingItems.length === 0 ? (
              <EmptyState
                emoji="🍿"
                title="No trending items found"
                body="We couldn't load the trending movies and TV shows right now."
              />
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                {trendingItems.map((item) => (
                  <div key={`${item.id}-${item.mediaType}`}>{renderDiscoveryCard(item)}</div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ── My lists ─────────────────────────────────────────────────────── */}
        {section === 'library' && (
          <>
            <div className="mb-4">
              <ListRail
                lists={lists}
                activeId={activeListId}
                onSelect={handleSelectList}
                onCreate={(name) => createListMutation.mutate(name)}
                isCreating={createListMutation.isPending}
              />
            </div>

            {loadingLists ? (
              <CardSkeletons />
            ) : !activeList ? (
              <EmptyState
                emoji="🎬"
                title="No lists yet"
                body="Create your first list, then save titles into it from Discover."
                action={
                  <Button variant="outline" onClick={() => setSection('discover')}>
                    Browse trending
                  </Button>
                }
              />
            ) : (
              <>
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <StatusFilter
                    value={libraryFilters.status}
                    counts={statusCounts}
                    onChange={(status) => handleFiltersChange({ ...libraryFilters, status })}
                  />
                  <div className="ml-auto">
                    <ListActionsMenu list={activeList} onDeleted={handleListDeleted} />
                  </div>
                </div>

                <WatchlistFiltersBar
                  filters={libraryFilters}
                  onChange={handleFiltersChange}
                  totalItems={watchlistTotal}
                />

                {loadingWatchlist ? (
                  <CardSkeletons />
                ) : watchlistItems.length === 0 ? (
                  hasActiveFilters(libraryFilters) ? (
                    <EmptyState
                      emoji="🔎"
                      title="Nothing matches these filters"
                      body={
                        listHasAnyItems
                          ? 'Try widening the status, type or genre filters.'
                          : 'This list is empty, so no filter will match yet.'
                      }
                      action={
                        <Button
                          variant="outline"
                          onClick={() => handleFiltersChange(DEFAULT_FILTERS)}
                        >
                          Clear filters
                        </Button>
                      }
                    />
                  ) : (
                    <EmptyState
                      emoji="👀"
                      title={`"${activeList.name}" is empty`}
                      body="Find something on Discover and save it here to start tracking it."
                      action={
                        <Button variant="outline" onClick={() => setSection('discover')}>
                          Browse trending
                        </Button>
                      }
                    />
                  )
                ) : (
                  <>
                    <VirtualizedWatchlistGrid
                      items={watchlistItems}
                      hasNextPage={hasNextPage ?? false}
                      isFetchingNextPage={isFetchingNextPage}
                      onFetchNextPage={fetchNextPage}
                      renderItem={renderLibraryCard}
                      layoutKey={`${activeList.id}-${libraryFilters.status ?? 'all'}`}
                    />

                    <SelectionToolbar
                      count={selection.size}
                      visibleCount={watchlistItems.length}
                      listName={`"${activeList.name}"`}
                      onMarkWatched={() => {
                        actions.setStatus(selectedInputs, 'WATCHED')
                        clearSelection()
                      }}
                      onMarkWantToWatch={() => {
                        actions.setStatus(selectedInputs, 'WANT_TO_WATCH')
                        clearSelection()
                      }}
                      onAddToLists={() => setBulkAddOpen(true)}
                      onRemoveFromList={() => {
                        actions.removeFromList(
                          selectedInputs,
                          activeList.id,
                          `"${activeList.name}"`,
                          listIdsByKey
                        )
                        clearSelection()
                      }}
                      onRemoveEverywhere={() => setBulkRemoveAllOpen(true)}
                      onSelectAll={() =>
                        setSelection(new Map(watchlistItems.map((item) => [titleKey(item), item])))
                      }
                      onClear={clearSelection}
                    />
                  </>
                )}
              </>
            )}
          </>
        )}

        {/* ── Shared with me ───────────────────────────────────────────────── */}
        {section === 'shared' &&
          (loadingShared ? (
            <CardSkeletons />
          ) : sharedWatchlists.length === 0 ? (
            <EmptyState
              emoji="🤝"
              title="No shared lists yet"
              body="When someone shares a list with you and you accept, it shows up here."
            />
          ) : (
            <>
              <WatchlistFiltersBar filters={sharedFilters} onChange={setSharedFilters} />
              <div className="flex flex-col gap-10">
                {sharedWatchlists.map((wl) => (
                  <SharedWatchlistSection
                    key={wl.id}
                    watchlist={wl}
                    filters={sharedFilters}
                    renderItem={renderSharedCard}
                  />
                ))}
              </div>
            </>
          ))}

        <ItemListsSheet
          open={sheetItem !== null}
          onOpenChange={(open) => {
            if (!open) setSheetItem(null)
          }}
          item={sheetItem}
          currentListIds={sheetListIds}
          currentStatus={sheetStatus}
          isSubmitting={actions.isSettingLists}
          onSubmit={(watchlistIds, status) => {
            if (!sheetItem) return
            actions.setLists(sheetItem, watchlistIds, status)
            setSheetItem(null)
          }}
        />

        <BulkAddToListsSheet
          open={bulkAddOpen}
          onOpenChange={setBulkAddOpen}
          lists={lists}
          itemCount={selection.size}
          isPending={actions.isAddingToLists}
          onSubmit={(watchlistIds) => {
            actions.addToLists(selectedInputs, watchlistIds)
            setBulkAddOpen(false)
            clearSelection()
          }}
        />

        <ConfirmSheet
          open={bulkRemoveAllOpen}
          onOpenChange={setBulkRemoveAllOpen}
          title={`Remove ${selection.size} title${selection.size === 1 ? '' : 's'} everywhere?`}
          description="They will be dropped from every one of your lists, not just this one. You can undo this from the toast that follows."
          confirmLabel="Remove from all lists"
          destructive
          onConfirm={() => {
            actions.removeEverywhere(selectedInputs, listIdsByKey)
            setBulkRemoveAllOpen(false)
            clearSelection()
          }}
        />
      </div>
    </TooltipProvider>
  )
}
