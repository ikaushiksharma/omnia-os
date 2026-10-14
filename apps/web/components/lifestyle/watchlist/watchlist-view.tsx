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
import { PageHeader, pageGutter } from '@repo/ui/components/page-header'
import { EmptyState, ErrorState } from '@repo/ui/components/state'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@repo/ui/components/tabs'
import { TooltipProvider } from '@repo/ui/components/tooltip'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Clapperboard,
  Compass,
  Film,
  Library,
  Loader2,
  Search,
  SearchX,
  SlidersHorizontal,
  TrendingUp,
  Users,
  X
} from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmSheet } from './confirm-sheet'
import { ItemListsSheet } from './item-lists-sheet'
import { ListActionsMenu } from './list-actions'
import { ListRail } from './list-rail'
import { type CardMedia, CardSkeletons, MediaCard } from './media-card'
import { BulkAddToListsSheet, SelectionToolbar } from './selection-toolbar'
import { SharedWatchlistSection } from './shared-watchlist-section'
import { useWatchlistActions } from './use-watchlist-actions'
import { VideoPlayerDialog } from './video-player-dialog'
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

function isSection(value: string | null): value is Section {
  return value === 'library' || value === 'discover' || value === 'shared'
}

const GRID_CLASS = 'grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 xl:grid-cols-5'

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

export function WatchlistView() {
  const queryClient = useQueryClient()
  const actions = useWatchlistActions()

  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const sectionParam = searchParams.get('section')
  const section: Section = isSection(sectionParam) ? sectionParam : 'library'
  const [selectedListId, setSelectedListId] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [libraryFilters, setLibraryFilters] = useState<WatchlistFilters>(DEFAULT_FILTERS)
  const [sharedFilters, setSharedFilters] = useState<WatchlistFilters>(DEFAULT_FILTERS)
  const [selection, setSelection] = useState<Map<string, WatchlistItem>>(new Map())
  const [sheetItem, setSheetItem] = useState<AddToWatchlistInput | null>(null)
  const [playingItem, setPlayingItem] = useState<CardMedia | null>(null)
  const playerTriggerRef = useRef<HTMLButtonElement | null>(null)
  const [bulkAddOpen, setBulkAddOpen] = useState(false)
  const [bulkRemoveAllOpen, setBulkRemoveAllOpen] = useState(false)

  // Typing searches on its own; the button is only there for the impatient.
  useEffect(() => {
    const id = setTimeout(() => setSearchQuery(searchInput.trim()), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(id)
  }, [searchInput])

  // ── Queries ───────────────────────────────────────────────────────────────

  const {
    data: lists = [],
    isLoading: loadingLists,
    isError: listsError,
    refetch: refetchLists
  } = useQuery({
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

  const {
    data: trendingItems = [],
    isLoading: loadingTrending,
    isError: trendingError,
    refetch: refetchTrending
  } = useQuery({
    queryKey: watchlistQueryKeys.trending,
    queryFn: watchlistApi.getTrending,
    staleTime: 1000 * 60 * 60 * 24,
    enabled: section === 'discover'
  })

  const {
    data: watchlistData,
    isLoading: loadingWatchlist,
    isError: watchlistError,
    refetch: refetchWatchlist,
    isFetchingNextPage,
    isFetchNextPageError,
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

  const {
    data: sharedWatchlists = [],
    isLoading: loadingShared,
    isError: sharedError,
    refetch: refetchShared
  } = useQuery({
    queryKey: watchlistQueryKeys.shared,
    queryFn: watchlistApi.getShared,
    enabled: section === 'shared'
  })

  const {
    data: searchData,
    isFetching: loadingSearch,
    isError: searchError,
    refetch: refetchSearch
  } = useQuery({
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

  const setSection = useCallback(
    (next: Section) => {
      const params = new URLSearchParams(searchParams.toString())
      if (next === 'library') params.delete('section')
      else params.set('section', next)
      const qs = params.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
      setSelection(new Map())
    },
    [pathname, router, searchParams]
  )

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
          onPlay={(trigger) => {
            playerTriggerRef.current = trigger
            setPlayingItem(media)
          }}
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

  const searchResultsFailed = isSearching && searchError && searchResults.length === 0

  return (
    <TooltipProvider disableHoverableContent>
      <Tabs
        value={section}
        onValueChange={(value) => isSection(value) && setSection(value)}
        className="mx-auto w-full max-w-7xl gap-0 pb-10"
      >
        <PageHeader
          title="Watchlist"
          description="What you want to watch and what you have seen. A title's status is shared across every list it is in."
        >
          <TabsList aria-label="Watchlist sections" className="w-full sm:w-fit">
            {SECTIONS.map(({ key, label, icon: Icon }) => (
              <TabsTrigger key={key} value={key}>
                <Icon aria-hidden />
                <span className={key === 'shared' ? 'hidden sm:inline' : ''}>{label}</span>
                {key === 'shared' && <span className="sm:hidden">Shared</span>}
              </TabsTrigger>
            ))}
          </TabsList>
        </PageHeader>

        {/* Discover */}
        <TabsContent value="discover" className={pageGutter}>
          <div className="relative mb-6 max-w-lg">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              aria-label="Search movies and TV shows"
              placeholder="Search movies and TV shows"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pr-10 pl-9 [&::-webkit-search-cancel-button]:hidden"
            />
            {searchInput && (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-0.5 -translate-y-1/2 text-muted-foreground"
              >
                {loadingSearch ? <Loader2 className="animate-spin" /> : <X />}
              </Button>
            )}
          </div>

          <div className="mb-4 flex items-baseline gap-2">
            <h2 className="text-sm font-semibold">
              {isSearching ? `Results for "${searchQuery}"` : 'Trending this week'}
            </h2>
            {isSearching && !searchResultsFailed && (
              <span className="text-xs text-muted-foreground tabular-nums">
                {searchResults.length}
              </span>
            )}
          </div>

          {isSearching ? (
            loadingSearch && searchResults.length === 0 ? (
              <CardSkeletons />
            ) : searchResultsFailed ? (
              <ErrorState
                title="Search failed"
                description="We couldn't reach the movie database. Try again in a moment."
                onRetry={() => refetchSearch()}
              />
            ) : searchResults.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title="No results"
                description="No movies or TV shows matched that search. Try a different term."
              />
            ) : (
              <div className={GRID_CLASS}>
                {searchResults.map((item) => (
                  <div key={`${item.id}-${item.mediaType}`}>{renderDiscoveryCard(item)}</div>
                ))}
              </div>
            )
          ) : loadingTrending ? (
            <CardSkeletons />
          ) : trendingError ? (
            <ErrorState title="Couldn't load trending titles" onRetry={() => refetchTrending()} />
          ) : trendingItems.length === 0 ? (
            <EmptyState
              icon={TrendingUp}
              title="Nothing trending right now"
              description="Search above to find a movie or show."
            />
          ) : (
            <div className={GRID_CLASS}>
              {trendingItems.map((item) => (
                <div key={`${item.id}-${item.mediaType}`}>{renderDiscoveryCard(item)}</div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* My lists */}
        <TabsContent value="library" className={pageGutter}>
          {loadingLists ? (
            <CardSkeletons />
          ) : listsError ? (
            <ErrorState title="Couldn't load your lists" onRetry={() => refetchLists()} />
          ) : (
            <>
              <div className="mb-4">
                <ListRail
                  lists={lists}
                  activeId={activeListId}
                  onSelect={handleSelectList}
                  onCreate={(name) => createListMutation.mutateAsync(name)}
                  isCreating={createListMutation.isPending}
                />
              </div>

              {!activeList ? (
                <EmptyState
                  icon={Clapperboard}
                  title="No lists yet"
                  description="Create your first list, then save titles into it from Discover."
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
                    totalItems={watchlistError ? undefined : watchlistTotal}
                  />

                  {loadingWatchlist ? (
                    <CardSkeletons />
                  ) : watchlistError && watchlistItems.length === 0 ? (
                    <ErrorState
                      title={`Couldn't load "${activeList.name}"`}
                      onRetry={() => refetchWatchlist()}
                    />
                  ) : watchlistItems.length === 0 ? (
                    hasActiveFilters(libraryFilters) ? (
                      <EmptyState
                        icon={SlidersHorizontal}
                        title="Nothing matches these filters"
                        description={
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
                        icon={Film}
                        title={`"${activeList.name}" is empty`}
                        description="Find something on Discover and save it here to start tracking it."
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
                        isFetchNextPageError={isFetchNextPageError}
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
                          setSelection(
                            new Map(watchlistItems.map((item) => [titleKey(item), item]))
                          )
                        }
                        onClear={clearSelection}
                      />
                    </>
                  )}
                </>
              )}
            </>
          )}
        </TabsContent>

        {/* Shared with me */}
        <TabsContent value="shared" className={pageGutter}>
          {loadingShared ? (
            <CardSkeletons />
          ) : sharedError ? (
            <ErrorState title="Couldn't load shared lists" onRetry={() => refetchShared()} />
          ) : sharedWatchlists.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No shared lists yet"
              description="When someone shares a list with you and you accept, it shows up here."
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
          )}
        </TabsContent>

        <VideoPlayerDialog
          item={playingItem}
          onClose={() => setPlayingItem(null)}
          returnFocusTo={playerTriggerRef}
        />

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
      </Tabs>
    </TooltipProvider>
  )
}
