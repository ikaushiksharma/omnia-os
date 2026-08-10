import type {
  AddToWatchlistInput,
  MediaItem,
  WatchItemStatus,
  WatchlistItem
} from '@repo/api-client'

/** A title. Status and list membership are keyed on this, never on a row id. */
export interface TitleRef {
  tmdbId: number
  mediaType: string
}

/** The cache key for a title, shared by every lookup map in this feature. */
export function titleKey(ref: TitleRef): string {
  return `${ref.tmdbId}-${ref.mediaType}`
}

export const STATUS_LABELS: Record<WatchItemStatus, string> = {
  WANT_TO_WATCH: 'Want to watch',
  WATCHED: 'Watched'
}

export function otherStatus(status: WatchItemStatus): WatchItemStatus {
  return status === 'WATCHED' ? 'WANT_TO_WATCH' : 'WATCHED'
}

/**
 * The two shapes a title arrives in — a TMDB search/trending hit and a saved
 * row — normalised to the payload every write endpoint takes. Carrying the full
 * payload is what lets a removal be undone without a second TMDB round trip.
 */
export function mediaItemToInput(item: MediaItem, status?: WatchItemStatus): AddToWatchlistInput {
  return {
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
}

export function watchlistItemToInput(item: WatchlistItem): AddToWatchlistInput {
  return {
    tmdbId: item.tmdbId,
    mediaType: item.mediaType,
    title: item.title,
    overview: item.overview,
    posterUrl: item.posterUrl,
    backdropUrl: item.backdropUrl,
    voteAverage: item.voteAverage,
    voteCount: item.voteCount,
    popularity: item.popularity,
    releaseDate: item.releaseDate,
    originalLanguage: item.originalLanguage,
    adult: item.adult,
    genreIds: item.genreIds,
    status: item.status
  }
}

/** React Query keys, in one place so the mutation cache patches cannot drift. */
export const watchlistQueryKeys = {
  keys: ['watchlist', 'keys'] as const,
  lists: ['watchlist', 'lists'] as const,
  /** Prefix for every own-list grid; the list id and filters follow. */
  items: ['watchlist', 'items'] as const,
  shared: ['watchlist', 'shared'] as const,
  trending: ['trending'] as const,
  search: (query: string) => ['search', query] as const
}
