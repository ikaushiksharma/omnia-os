'use client'

import type { SharedWatchlistMeta, WatchlistItem } from '@repo/api-client'
import { watchlistApi } from '@repo/api-client'
import { Avatar, AvatarFallback, AvatarImage } from '@repo/ui/components/avatar'
import { Button } from '@repo/ui/components/button'
import { ErrorState } from '@repo/ui/components/state'
import { useInfiniteQuery } from '@tanstack/react-query'
import { RotateCw } from 'lucide-react'
import type React from 'react'
import { useEffect, useRef } from 'react'
import { CardSkeletons } from './media-card'
import type { WatchlistFilters } from './watchlist-filters'

interface Props {
  watchlist: SharedWatchlistMeta
  filters: WatchlistFilters
  renderItem: (item: WatchlistItem) => React.ReactNode
}

export function SharedWatchlistSection({ watchlist, filters, renderItem }: Props) {
  const sentinelRef = useRef<HTMLDivElement>(null)

  const {
    data,
    isLoading,
    isError,
    refetch,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
    hasNextPage
  } = useInfiniteQuery({
    // Kept off the ['watchlist','items'] prefix on purpose: these rows carry the
    // owner's status, so the viewer's own status patches must not reach them.
    queryKey: ['watchlist', 'sharedItems', watchlist.id, filters],
    queryFn: ({ pageParam }) =>
      watchlistApi.getById(watchlist.id, {
        page: pageParam as number,
        limit: 20,
        sortBy: filters.sortBy,
        order: filters.order,
        genres: filters.genres.length ? filters.genres : undefined,
        mediaType: filters.mediaType
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.hasNextPage ? lastPage.page + 1 : undefined)
  })

  const items = data?.pages.flatMap((p) => p.items) ?? []
  const total = data?.pages[0]?.total ?? watchlist.totalItems

  useEffect(() => {
    const el = sentinelRef.current
    if (!el || !hasNextPage || isFetchNextPageError) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isFetchingNextPage) {
          fetchNextPage()
        }
      },
      { threshold: 0.1 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage])

  return (
    <section aria-labelledby={`shared-${watchlist.id}`}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Avatar className="h-7 w-7">
          <AvatarImage src={watchlist.user.image ?? undefined} alt="" />
          <AvatarFallback className="text-xs">
            {watchlist.user.name?.slice(0, 2).toUpperCase() ?? '??'}
          </AvatarFallback>
        </Avatar>
        <h3 id={`shared-${watchlist.id}`} className="text-base font-semibold">
          {watchlist.name}
        </h3>
        <span className="text-xs text-muted-foreground">shared by {watchlist.user.name}</span>
        <span className="ml-auto text-xs text-muted-foreground shrink-0 tabular-nums">
          {total.toLocaleString()} item{total !== 1 ? 's' : ''}
        </span>
      </div>

      {isLoading ? (
        <CardSkeletons />
      ) : isError && items.length === 0 ? (
        <ErrorState compact title="Couldn't load this list" onRetry={() => refetch()} />
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4">No items match the current filters.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
            {items.map((item) => (
              <div key={`${item.tmdbId}-${item.mediaType}`}>{renderItem(item)}</div>
            ))}
          </div>
          <div ref={sentinelRef} className="h-8" />
          {isFetchNextPageError && !isFetchingNextPage && (
            <div role="alert" className="flex items-center justify-center gap-3 py-4">
              <p className="text-sm text-muted-foreground">Couldn&apos;t load more titles.</p>
              <Button variant="outline" size="sm" onClick={() => fetchNextPage()}>
                <RotateCw />
                Try again
              </Button>
            </div>
          )}
          {isFetchingNextPage && (
            <div className="mt-3">
              <CardSkeletons />
            </div>
          )}
        </>
      )}
    </section>
  )
}
