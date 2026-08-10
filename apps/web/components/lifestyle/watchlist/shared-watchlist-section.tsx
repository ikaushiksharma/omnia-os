'use client'

import type { SharedWatchlistMeta, WatchlistItem } from '@repo/api-client'
import { watchlistApi } from '@repo/api-client'
import { Avatar, AvatarFallback, AvatarImage } from '@repo/ui/components/avatar'
import { useInfiniteQuery } from '@tanstack/react-query'
import type React from 'react'
import { useEffect, useRef } from 'react'
import { CardSkeletons } from '@/components/lifestyle/watchlist/media-card'
import type { WatchlistFilters } from './watchlist-filters'

interface Props {
  watchlist: SharedWatchlistMeta
  filters: WatchlistFilters
  renderItem: (item: WatchlistItem) => React.ReactNode
}

export function SharedWatchlistSection({ watchlist, filters, renderItem }: Props) {
  const sentinelRef = useRef<HTMLDivElement>(null)

  const { data, isLoading, isFetchingNextPage, fetchNextPage, hasNextPage } = useInfiniteQuery({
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
    if (!el || !hasNextPage) return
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
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  return (
    <div>
      <div className="mb-3 flex items-center gap-2 flex-wrap">
        <Avatar className="h-7 w-7">
          <AvatarImage src={watchlist.user.image ?? undefined} alt="" />
          <AvatarFallback className="text-[10px]">
            {watchlist.user.name?.slice(0, 2).toUpperCase() ?? '??'}
          </AvatarFallback>
        </Avatar>
        <h3 className="text-base font-semibold">{watchlist.name}</h3>
        <span className="text-xs text-muted-foreground">shared by {watchlist.user.name}</span>
        <span className="ml-auto text-xs text-muted-foreground shrink-0 tabular-nums">
          {total.toLocaleString()} item{total !== 1 ? 's' : ''}
        </span>
      </div>

      {isLoading ? (
        <CardSkeletons />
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
          {isFetchingNextPage && (
            <div className="mt-3">
              <CardSkeletons />
            </div>
          )}
        </>
      )}
    </div>
  )
}
