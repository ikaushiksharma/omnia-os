'use client'

import type {
  AddToWatchlistInput,
  MediaItem,
  PaginatedWatchlistDetail,
  SharedWatchlistMeta,
  WatchItemStatus,
  WatchlistKey,
  WatchlistListItem
} from '@repo/api-client'
import { ApiError, watchlistApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@repo/ui/components/dropdown-menu'
import { Input } from '@repo/ui/components/input'
import {
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query'
import { Bookmark, Eye, ListChecks, ListVideo, Loader2 } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ManageWatchlistsSheet } from '@/components/lifestyle/watchlist/manage-watchlists-sheet'
import { CardSkeletons, MediaCard } from '@/components/lifestyle/watchlist/media-card'
import { ShareWatchlistButton } from '@/components/lifestyle/watchlist/share-watchlist-sheet'
import { SharedWatchlistSection } from '@/components/lifestyle/watchlist/shared-watchlist-section'
import { VirtualizedWatchlistGrid } from '@/components/lifestyle/watchlist/virtualized-watchlist-grid'
import type { WatchlistFilters } from '@/components/lifestyle/watchlist/watchlist-filters'
import {
  DEFAULT_FILTERS,
  isDefaultFilters,
  WatchlistFiltersBar
} from '@/components/lifestyle/watchlist/watchlist-filters'
import { WatchlistMultiSelectSheet } from '@/components/lifestyle/watchlist/watchlist-multiselect-sheet'

type Tab = 'trending' | 'shared' | 'search' | (string & {})

/**
 * A title holds one status per user, however many lists it appears in, so the
 * key cache keeps one entry per title rather than appending a second one.
 */
function upsertWatchlistKey(prev: WatchlistKey[], next: WatchlistKey): WatchlistKey[] {
  return [
    ...prev.filter((k) => !(k.tmdbId === next.tmdbId && k.mediaType === next.mediaType)),
    next
  ]
}

export function WatchlistView() {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<Tab>('trending')
  const [searchInput, setSearchInput] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [watchlistFilters, setWatchlistFilters] = useState<WatchlistFilters>(DEFAULT_FILTERS)
  const [pendingItem, setPendingItem] = useState<AddToWatchlistInput | null>(null)
  const [multiSelectOpen, setMultiSelectOpen] = useState(false)
  const [manageOpen, setManageOpen] = useState(false)

  // ── Queries ──────────────────────────────────────────────────────────────

  const { data: trendingItems = [], isLoading: loadingTrending } = useQuery({
    queryKey: ['trending'],
    queryFn: watchlistApi.getTrending,
    staleTime: 1000 * 60 * 60 * 24
  })

  const { data: watchlistKeys = [] } = useQuery({
    queryKey: ['watchlist', 'keys'],
    queryFn: watchlistApi.getWatchlistKeys
  })

  const { data: lists = [] } = useQuery({
    queryKey: ['watchlist', 'lists'],
    queryFn: watchlistApi.getLists
  })

  const activeWatchlistId = lists.some((l) => l.id === activeTab) ? activeTab : null

  const {
    data: watchlistData,
    isLoading: loadingWatchlist,
    isFetchingNextPage,
    fetchNextPage,
    hasNextPage
  } = useInfiniteQuery({
    queryKey: ['watchlist', 'items', activeWatchlistId, watchlistFilters],
    queryFn: ({ pageParam }) =>
      watchlistApi.getById(activeWatchlistId!, {
        page: pageParam as number,
        limit: 20,
        sortBy: watchlistFilters.sortBy,
        order: watchlistFilters.order,
        genres: watchlistFilters.genres.length ? watchlistFilters.genres : undefined,
        mediaType: watchlistFilters.mediaType
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.hasNextPage ? lastPage.page + 1 : undefined),
    enabled: !!activeWatchlistId
  })

  const watchlistItems = useMemo(
    () => watchlistData?.pages.flatMap((p) => p.items) ?? [],
    [watchlistData]
  )
  const watchlistTotal = watchlistData?.pages[0]?.total ?? 0

  const { data: watchlistInfo } = useQuery({
    queryKey: ['watchlist', 'info'],
    queryFn: watchlistApi.getInfo
  })

  const { data: sharedWatchlists = [], isLoading: loadingShared } = useQuery({
    queryKey: ['watchlist', 'shared'],
    queryFn: watchlistApi.getShared,
    enabled: activeTab === 'shared'
  })

  const { data: searchData, isLoading: loadingSearch } = useQuery({
    queryKey: ['search', submittedQuery],
    queryFn: () => watchlistApi.search(submittedQuery),
    enabled: !!submittedQuery
  })

  const searchResults = searchData?.results ?? []

  // ── Mutations ─────────────────────────────────────────────────────────────

  const addMutation = useMutation({
    mutationFn: watchlistApi.add,
    onSuccess: (saved) => {
      const first = saved[0]
      if (first) {
        queryClient.setQueryData<WatchlistKey[]>(['watchlist', 'keys'], (prev = []) =>
          upsertWatchlistKey(prev, {
            tmdbId: first.tmdbId,
            mediaType: first.mediaType,
            status: first.status
          })
        )
      }
      queryClient.invalidateQueries({ queryKey: ['watchlist', 'items'] })
      queryClient.invalidateQueries({ queryKey: ['watchlist', 'lists'] })
      const label = saved.length > 1 ? `${saved.length} watchlists` : 'watchlist'
      toast.success(`Added "${first?.title ?? 'item'}" to ${label}`)
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to add item')
    }
  })

  const removeMutation = useMutation({
    mutationFn: ({ tmdbId, mediaType }: { tmdbId: number; mediaType: string }) =>
      watchlistApi.remove(tmdbId, mediaType),
    onSuccess: (_, { tmdbId, mediaType }) => {
      queryClient.setQueryData<WatchlistKey[]>(['watchlist', 'keys'], (prev = []) =>
        prev.filter((k) => !(k.tmdbId === tmdbId && k.mediaType === mediaType))
      )
      queryClient.setQueriesData<InfiniteData<PaginatedWatchlistDetail>>(
        { queryKey: ['watchlist', 'items'] },
        (old) => {
          if (!old) return old
          return {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              items: page.items.filter(
                (item) => !(item.tmdbId === tmdbId && item.mediaType === mediaType)
              ),
              total: Math.max(0, page.total - 1)
            }))
          }
        }
      )
      queryClient.invalidateQueries({ queryKey: ['watchlist', 'lists'] })
      toast.success('Removed from watchlist')
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to remove item')
    }
  })

  const statusMutation = useMutation({
    mutationFn: ({
      tmdbId,
      mediaType,
      status
    }: {
      tmdbId: number
      mediaType: string
      status: WatchItemStatus
    }) => watchlistApi.updateItemStatus(tmdbId, mediaType, status),
    onMutate: ({ tmdbId, mediaType, status }) => {
      // Optimistic: the badge and buttons flip immediately.
      queryClient.setQueryData<WatchlistKey[]>(['watchlist', 'keys'], (prev = []) =>
        prev.map((k) => (k.tmdbId === tmdbId && k.mediaType === mediaType ? { ...k, status } : k))
      )
      queryClient.setQueriesData<InfiniteData<PaginatedWatchlistDetail>>(
        { queryKey: ['watchlist', 'items'] },
        (old) =>
          old && {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              items: page.items.map((item) =>
                item.tmdbId === tmdbId && item.mediaType === mediaType ? { ...item, status } : item
              )
            }))
          }
      )
    },
    onSuccess: (_, { status }) => {
      toast.success(status === 'WATCHED' ? 'Marked as watched' : 'Moved to want to watch')
    },
    onError: (err) => {
      queryClient.invalidateQueries({ queryKey: ['watchlist', 'keys'] })
      queryClient.invalidateQueries({ queryKey: ['watchlist', 'items'] })
      toast.error(err instanceof ApiError ? err.message : 'Failed to update status')
    }
  })

  const listStatusMutation = useMutation({
    mutationFn: ({ listId, status }: { listId: string; status: WatchItemStatus }) =>
      watchlistApi.setListStatus(listId, status),
    onSuccess: ({ updated }, { status }) => {
      queryClient.invalidateQueries({ queryKey: ['watchlist', 'keys'] })
      queryClient.invalidateQueries({ queryKey: ['watchlist', 'items'] })
      const label = status === 'WATCHED' ? 'watched' : 'want to watch'
      toast.success(
        updated === 0
          ? `Every item was already marked as ${label}`
          : `Marked ${updated} item${updated === 1 ? '' : 's'} as ${label}`
      )
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update list')
    }
  })

  // ── Helpers ───────────────────────────────────────────────────────────────

  const statusByKey = useMemo(() => {
    const map = new Map<string, WatchItemStatus>()
    for (const k of watchlistKeys) {
      const key = `${k.tmdbId}-${k.mediaType}`
      // Should a title still be represented by more than one key, a WATCHED
      // row must not lose to a WANT_TO_WATCH one that happens to come later.
      if (map.get(key) !== 'WATCHED') map.set(key, k.status)
    }
    return map
  }, [watchlistKeys])

  const watchlistSet = useMemo(
    () => new Set(watchlistKeys.map((k) => `${k.tmdbId}-${k.mediaType}`)),
    [watchlistKeys]
  )

  const handleSearch = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      const q = searchInput.trim()
      if (!q) return
      setSubmittedQuery(q)
      setActiveTab('search')
    },
    [searchInput]
  )

  const handleAddFromMedia = useCallback((item: MediaItem, status: WatchItemStatus) => {
    const dto: AddToWatchlistInput = {
      tmdbId: item.id,
      mediaType: item.mediaType,
      title: item.title,
      overview: item.overview,
      posterUrl: item.posterUrl ?? null,
      backdropUrl: item.backdropUrl ?? null,
      voteAverage: item.voteAverage,
      voteCount: item.voteCount,
      popularity: item.popularity,
      releaseDate: item.releaseDate ?? null,
      originalLanguage: item.originalLanguage,
      adult: item.adult,
      genreIds: item.genreIds,
      status
    }
    setPendingItem(dto)
    setMultiSelectOpen(true)
  }, [])

  const handleAdd = useCallback((dto: AddToWatchlistInput) => {
    setPendingItem(dto)
    setMultiSelectOpen(true)
  }, [])

  const handleRemove = useCallback(
    (tmdbId: number, mediaType: string) => removeMutation.mutate({ tmdbId, mediaType }),
    [removeMutation]
  )

  const handleSetStatus = useCallback(
    (tmdbId: number, mediaType: string, status: WatchItemStatus) =>
      statusMutation.mutate({ tmdbId, mediaType, status }),
    [statusMutation]
  )

  const isMutatingKey = useCallback(
    (key: string) =>
      (addMutation.isPending &&
        pendingItem !== null &&
        `${pendingItem.tmdbId}-${pendingItem.mediaType}` === key) ||
      (removeMutation.isPending &&
        removeMutation.variables !== undefined &&
        `${removeMutation.variables.tmdbId}-${removeMutation.variables.mediaType}` === key) ||
      (statusMutation.isPending &&
        statusMutation.variables !== undefined &&
        `${statusMutation.variables.tmdbId}-${statusMutation.variables.mediaType}` === key),
    [
      addMutation.isPending,
      pendingItem,
      removeMutation.isPending,
      removeMutation.variables,
      statusMutation.isPending,
      statusMutation.variables
    ]
  )

  // ── Tabs ──────────────────────────────────────────────────────────────────

  const tabs = useMemo<{ key: Tab; label: string; count?: number }[]>(
    () => [
      { key: 'trending' as Tab, label: 'Trending' },
      ...(lists as WatchlistListItem[]).map((list) => ({
        key: list.id as Tab,
        label: list.name,
        count: list.totalItems || undefined
      })),
      {
        key: 'shared' as Tab,
        label: 'Shared with me',
        count: (sharedWatchlists as SharedWatchlistMeta[]).length || undefined
      },
      ...(submittedQuery || activeTab === 'search'
        ? [{ key: 'search' as Tab, label: 'Search Results', count: searchResults.length }]
        : [])
    ],
    [lists, sharedWatchlists, submittedQuery, activeTab, searchResults.length]
  )

  const isLoading =
    (activeTab === 'trending' && loadingTrending) ||
    (!!activeWatchlistId && loadingWatchlist) ||
    (activeTab === 'shared' && loadingShared) ||
    (activeTab === 'search' && loadingSearch)

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="mx-auto max-w-7xl px-2 py-6 sm:px-4 md:px-8">
      <div className="mb-6 flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold tracking-tight">Watchlist</h2>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setManageOpen(true)}
              className="gap-1.5"
            >
              <ListVideo className="h-3.5 w-3.5" />
              Manage Lists
            </Button>
            {watchlistInfo && (
              <ShareWatchlistButton
                watchlistId={watchlistInfo.id}
                watchlistName={watchlistInfo.name}
              />
            )}
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Browse trending titles, search, and manage your personal watchlist.
        </p>
      </div>

      <WatchlistMultiSelectSheet
        open={multiSelectOpen}
        onOpenChange={setMultiSelectOpen}
        item={pendingItem}
        onSuccess={(saved) => {
          const first = saved[0]
          if (first) {
            queryClient.setQueryData<WatchlistKey[]>(['watchlist', 'keys'], (prev = []) =>
              upsertWatchlistKey(prev, {
                tmdbId: first.tmdbId,
                mediaType: first.mediaType,
                status: first.status
              })
            )
          }
          queryClient.invalidateQueries({ queryKey: ['watchlist', 'items'] })
          queryClient.invalidateQueries({ queryKey: ['watchlist', 'lists'] })
          const label = saved.length > 1 ? `${saved.length} watchlists` : 'watchlist'
          toast.success(`Added "${first?.title ?? 'item'}" to ${label}`)
          setPendingItem(null)
        }}
      />

      <ManageWatchlistsSheet open={manageOpen} onOpenChange={setManageOpen} />

      {/* Search */}
      <form onSubmit={handleSearch} className="mb-8 flex gap-2 max-w-lg">
        <Input
          placeholder="Search movies & TV shows..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="flex-1 shadow-sm"
        />
        <Button type="submit" disabled={loadingSearch || !searchInput.trim()} className="shadow-sm">
          {loadingSearch ? 'Searching…' : 'Search'}
        </Button>
      </form>

      {/* Tabs */}
      <div className="mb-6 flex gap-2 border-b">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`relative px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === tab.key
                ? 'text-foreground after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-t-lg'
            }`}
          >
            {tab.label}
            {tab.count !== undefined && tab.count > 0 && (
              <span
                className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  activeTab === tab.key
                    ? 'bg-foreground text-background'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="pb-10">
        {isLoading ? (
          <CardSkeletons />
        ) : (
          <div>
            {/* ── Trending ─────────────────────────────────────────────────── */}
            {activeTab === 'trending' &&
              (trendingItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <span className="text-4xl mb-4">🍿</span>
                  <h3 className="text-lg font-semibold">No trending items found</h3>
                  <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                    We couldn't load the trending movies and TV shows at this time.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                  {trendingItems.map((item) => (
                    <MediaCard
                      key={`${item.id}-${item.mediaType}`}
                      item={item}
                      inWatchlist={watchlistSet.has(`${item.id}-${item.mediaType}`)}
                      status={statusByKey.get(`${item.id}-${item.mediaType}`) ?? null}
                      onAdd={(status) => handleAddFromMedia(item, status)}
                      onRemove={() => handleRemove(item.id, item.mediaType)}
                      onSetStatus={(status) => handleSetStatus(item.id, item.mediaType, status)}
                      isPending={isMutatingKey(`${item.id}-${item.mediaType}`)}
                    />
                  ))}
                </div>
              ))}

            {/* ── Watchlist ────────────────────────────────────────────────── */}
            {activeWatchlistId && (
              <>
                {watchlistData && watchlistItems.length === 0 ? (
                  isDefaultFilters(watchlistFilters) ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <span className="text-4xl mb-4">👀</span>
                      <h3 className="text-lg font-semibold">Your watchlist is empty</h3>
                      <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                        Search or browse trending titles to add them to your watchlist and keep
                        track of what to watch next.
                      </p>
                      <Button
                        variant="outline"
                        className="mt-6"
                        onClick={() => setActiveTab('trending')}
                      >
                        Browse Trending
                      </Button>
                    </div>
                  ) : (
                    <div>
                      <WatchlistFiltersBar
                        filters={watchlistFilters}
                        onChange={setWatchlistFilters}
                        totalItems={0}
                      />
                      <div className="flex flex-col items-center justify-center py-16 text-center">
                        <span className="text-4xl mb-4">🔎</span>
                        <h3 className="text-lg font-semibold">No items match your filters</h3>
                        <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                          Try adjusting or clearing the active filters.
                        </p>
                        <Button
                          variant="outline"
                          className="mt-6"
                          onClick={() => setWatchlistFilters(DEFAULT_FILTERS)}
                        >
                          Clear Filters
                        </Button>
                      </div>
                    </div>
                  )
                ) : (
                  <>
                    <WatchlistFiltersBar
                      filters={watchlistFilters}
                      onChange={setWatchlistFilters}
                      totalItems={watchlistTotal}
                      action={
                        // Hidden while a genre/type filter narrows the grid: the
                        // action covers the whole list, not the visible subset.
                        activeWatchlistId &&
                        watchlistFilters.genres.length === 0 &&
                        !watchlistFilters.mediaType && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={listStatusMutation.isPending}
                                className="h-7 gap-1.5 px-2.5 text-xs"
                              >
                                {listStatusMutation.isPending ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <ListChecks className="h-3.5 w-3.5" />
                                )}
                                Mark all
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() =>
                                  listStatusMutation.mutate({
                                    listId: activeWatchlistId,
                                    status: 'WATCHED'
                                  })
                                }
                              >
                                <Eye className="h-3.5 w-3.5" />
                                Mark all as watched
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  listStatusMutation.mutate({
                                    listId: activeWatchlistId,
                                    status: 'WANT_TO_WATCH'
                                  })
                                }
                              >
                                <Bookmark className="h-3.5 w-3.5" />
                                Mark all as want to watch
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )
                      }
                    />
                    <VirtualizedWatchlistGrid
                      items={watchlistItems}
                      hasNextPage={hasNextPage ?? false}
                      isFetchingNextPage={isFetchingNextPage}
                      onFetchNextPage={fetchNextPage}
                      onRemove={handleRemove}
                      onSetStatus={handleSetStatus}
                      isMutatingKey={isMutatingKey}
                    />
                  </>
                )}
              </>
            )}

            {/* ── Shared with me ───────────────────────────────────────────── */}
            {activeTab === 'shared' &&
              ((sharedWatchlists as SharedWatchlistMeta[]).length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <span className="text-4xl mb-4">🤝</span>
                  <h3 className="text-lg font-semibold">No shared watchlists yet</h3>
                  <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                    When someone shares their watchlist with you and you accept, it will appear
                    here.
                  </p>
                </div>
              ) : (
                <>
                  <WatchlistFiltersBar filters={watchlistFilters} onChange={setWatchlistFilters} />
                  <div className="flex flex-col gap-10">
                    {(sharedWatchlists as SharedWatchlistMeta[]).map((wl) => (
                      <SharedWatchlistSection
                        key={wl.id}
                        watchlist={wl}
                        filters={watchlistFilters}
                        watchlistSet={watchlistSet}
                        statusByKey={statusByKey}
                        onAdd={handleAdd}
                        onRemove={handleRemove}
                        onSetStatus={handleSetStatus}
                        isMutatingKey={isMutatingKey}
                      />
                    ))}
                  </div>
                </>
              ))}

            {/* ── Search ───────────────────────────────────────────────────── */}
            {activeTab === 'search' &&
              (searchResults.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <span className="text-4xl mb-4">🔍</span>
                  <h3 className="text-lg font-semibold">No results found</h3>
                  <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                    We couldn't find any movies or TV shows matching your search query. Try a
                    different term.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                  {searchResults.map((item) => (
                    <MediaCard
                      key={`${item.id}-${item.mediaType}`}
                      item={item}
                      inWatchlist={watchlistSet.has(`${item.id}-${item.mediaType}`)}
                      status={statusByKey.get(`${item.id}-${item.mediaType}`) ?? null}
                      onAdd={(status) => handleAddFromMedia(item, status)}
                      onRemove={() => handleRemove(item.id, item.mediaType)}
                      onSetStatus={(status) => handleSetStatus(item.id, item.mediaType, status)}
                      isPending={isMutatingKey(`${item.id}-${item.mediaType}`)}
                    />
                  ))}
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  )
}
