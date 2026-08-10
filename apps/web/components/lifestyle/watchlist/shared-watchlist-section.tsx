'use client'

import type { AddToWatchlistInput, SharedWatchlistMeta, WatchItemStatus } from '@repo/api-client'
import { watchlistApi } from '@repo/api-client'
import { useInfiniteQuery } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { CardSkeletons, MediaCard } from '@/components/lifestyle/watchlist/media-card'
import type { WatchlistFilters } from './watchlist-filters'

interface Props {
  watchlist: SharedWatchlistMeta
  filters: WatchlistFilters
  watchlistSet: Set<string>
  /** The viewer's own watch state per `tmdbId-mediaType` — not the list owner's. */
  statusByKey: Map<string, WatchItemStatus>
  onAdd: (dto: AddToWatchlistInput) => void
  onRemove: (tmdbId: number, mediaType: string) => void
  onSetStatus: (tmdbId: number, mediaType: string, status: WatchItemStatus) => void
  isMutatingKey: (key: string) => boolean
}

export function SharedWatchlistSection({
  watchlist,
  filters,
  watchlistSet,
  statusByKey,
  onAdd,
  onRemove,
  onSetStatus,
  isMutatingKey
}: Props) {
  const sentinelRef = useRef<HTMLDivElement>(null)

  const { data, isLoading, isFetchingNextPage, fetchNextPage, hasNextPage } = useInfiniteQuery({
    queryKey: ['watchlist', 'shared', watchlist.id, filters],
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
        <h3 className="text-base font-semibold">{watchlist.name}</h3>
        <span className="text-xs text-muted-foreground">shared by {watchlist.user.name}</span>
        <span className="ml-auto text-xs text-muted-foreground shrink-0">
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
              <MediaCard
                key={`${item.tmdbId}-${item.mediaType}`}
                item={{
                  id: item.tmdbId,
                  mediaType: item.mediaType,
                  title: item.title,
                  overview: item.overview,
                  posterUrl: item.posterUrl,
                  releaseDate: item.releaseDate,
                  voteAverage: item.voteAverage
                }}
                inWatchlist={watchlistSet.has(`${item.tmdbId}-${item.mediaType}`)}
                status={statusByKey.get(`${item.tmdbId}-${item.mediaType}`) ?? null}
                onAdd={(status) =>
                  onAdd({
                    tmdbId: item.tmdbId,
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
                  })
                }
                onRemove={() => onRemove(item.tmdbId, item.mediaType)}
                onSetStatus={(status) => onSetStatus(item.tmdbId, item.mediaType, status)}
                isPending={isMutatingKey(`${item.tmdbId}-${item.mediaType}`)}
              />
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
