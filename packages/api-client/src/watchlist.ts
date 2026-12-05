import { apiFetch } from './client'

export interface MediaItem {
  id: number
  title: string
  overview: string
  mediaType: string
  adult: boolean
  originalLanguage: string
  genreIds: number[]
  popularity: number
  releaseDate: string | null
  voteAverage: number
  voteCount: number
  posterUrl: string | null
  backdropUrl: string | null
}

export type WatchItemStatus = 'WANT_TO_WATCH' | 'WATCHED'

export interface WatchlistItem {
  id: number
  watchlistId: string
  tmdbId: number
  title: string
  overview: string
  mediaType: string
  adult: boolean
  originalLanguage: string
  genreIds: number[]
  popularity: number
  releaseDate: string | null
  voteAverage: number
  voteCount: number
  posterUrl: string | null
  backdropUrl: string | null
  createdAt: string
  status: WatchItemStatus
}

export interface WatchlistKey {
  tmdbId: number
  mediaType: string
  status: WatchItemStatus
  /** Every list of the user's that holds this title. */
  listIds: string[]
}

export interface WatchlistInfo {
  id: string
  name: string
}

export interface WatchlistStatusCounts {
  wantToWatch: number
  watched: number
}

export interface WatchlistListItem {
  id: string
  name: string
  userId: string
  createdAt: string
  updatedAt: string
  totalItems: number
  statusCounts: WatchlistStatusCounts
}

export interface WatchlistOwner {
  id: string
  name: string
  email: string
  image: string | null
}

/** @deprecated Use PaginatedWatchlistDetail for getById responses */
export interface WatchlistResponse {
  id: string
  name: string
  userId: string
  createdAt: string
  updatedAt: string
  user: WatchlistOwner
  items: WatchlistItem[]
}

export interface PaginatedWatchlistItems {
  items: WatchlistItem[]
  total: number
  page: number
  limit: number
  hasNextPage: boolean
  /** Ignores the `status` filter, so the filter can label the option you are not on. */
  statusCounts: WatchlistStatusCounts
}

export interface PaginatedWatchlistDetail extends PaginatedWatchlistItems {
  id: string
  name: string
  userId: string
  createdAt: string
  updatedAt: string
  user: WatchlistOwner
}

export interface SharedWatchlistMeta {
  id: string
  name: string
  userId: string
  createdAt: string
  updatedAt: string
  user: WatchlistOwner
  totalItems: number
}

export interface InvitationResponse {
  id: string
  watchlistId: string
  senderId: string
  receiverId: string
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED'
  createdAt: string
  updatedAt: string
  sender: {
    id: string
    name: string
    email: string
    image: string | null
  }
  watchlist: {
    id: string
    name: string
  }
}

export interface PaginatedMediaItems {
  page: number
  total_pages: number
  total_results: number
  results: MediaItem[]
}

export interface AddToWatchlistInput {
  tmdbId: number
  mediaType: string
  title: string
  overview: string
  posterUrl: string | null
  backdropUrl: string | null
  voteAverage: number
  voteCount: number
  popularity: number
  releaseDate: string | null
  originalLanguage: string
  adult: boolean
  genreIds: number[]
  watchlistIds?: string[]
  status?: WatchItemStatus
}

export interface ImportWatchlistResult {
  imported: number
  failed: string[]
  alreadyExists: string[]
}

export interface WatchlistQueryParams {
  query?: string
  page?: number
  limit?: number
  sortBy?: 'createdAt' | 'voteAverage' | 'popularity'
  order?: 'asc' | 'desc'
  genres?: number[]
  mediaType?: 'movie' | 'tv'
  status?: WatchItemStatus
}

/** A title, as referenced by the bulk endpoints. */
export interface WatchlistItemRef {
  tmdbId: number
  mediaType: string
}

export interface SetItemListsInput extends AddToWatchlistInput {
  /** Becomes the exact set of lists holding the title; `[]` removes it everywhere. */
  watchlistIds: string[]
}

function buildWatchlistParams(params?: WatchlistQueryParams): string {
  if (!params) return ''
  const p = new URLSearchParams()
  if (params.page !== undefined) p.set('page', String(params.page))
  if (params.limit !== undefined) p.set('limit', String(params.limit))
  if (params.sortBy) p.set('sortBy', params.sortBy)
  if (params.order) p.set('order', params.order)
  if (params.genres?.length) p.set('genres', params.genres.join(','))
  if (params.mediaType) p.set('mediaType', params.mediaType)
  if (params.status) p.set('status', params.status)
  if (params.query) p.set('query', params.query)
  const str = p.toString()
  return str ? `?${str}` : ''
}

export interface WatchlistTitleDetails {
  overview: string
  backdropUrl: string | null
  logoUrl: string | null
  genres: string[]
  voteAverage: number
  voteCount: number
  runtime: number | null
  status: string | null
  certification: string | null
  trailerKey: string | null
  cast: { id: string; name: string; character: string; profileUrl: string | null }[]
  seasons: { number: number; name: string }[]
  collection: { id: number; name: string } | null
}

export interface WatchlistEpisode {
  id: number
  number: number
  season: number
  title: string
  overview: string
  airDate: string | null
  runtime: number | null
  stillUrl: string | null
}

export interface WatchlistCollection {
  name: string
  parts: { id: number; title: string; releaseDate: string; posterUrl: string | null }[]
}

export const watchlistApi = {
  getTitleDetails: (mediaType: 'movie' | 'tv', id: number) =>
    apiFetch<WatchlistTitleDetails>(`/lifestyle/watchlist/details/${mediaType}/${id}`),

  getSeasonDetails: (id: number, season: number) =>
    apiFetch<WatchlistEpisode[]>(`/lifestyle/watchlist/details/tv/${id}/season/${season}`),

  getCollectionDetails: (id: number) =>
    apiFetch<WatchlistCollection>(`/lifestyle/watchlist/collections/${id}`),

  getWatchlist: (params?: WatchlistQueryParams) =>
    apiFetch<PaginatedWatchlistItems>(`/lifestyle/watchlist${buildWatchlistParams(params)}`),

  getWatchlistKeys: () => apiFetch<WatchlistKey[]>('/lifestyle/watchlist/keys'),

  getInfo: () => apiFetch<WatchlistInfo>('/lifestyle/watchlist/mine'),

  getTrending: () => apiFetch<MediaItem[]>('/lifestyle/watchlist/trending'),

  search: (query: string, mediaType?: string, page = 1) => {
    const params = new URLSearchParams({ query, page: String(page) })
    if (mediaType) params.set('media_type', mediaType)
    return apiFetch<PaginatedMediaItems>(`/lifestyle/watchlist/search?${params}`)
  },

  getShared: () => apiFetch<SharedWatchlistMeta[]>('/lifestyle/watchlist/shared'),

  getById: (id: string, params?: WatchlistQueryParams) =>
    apiFetch<PaginatedWatchlistDetail>(`/lifestyle/watchlist/${id}${buildWatchlistParams(params)}`),

  shareWatchlist: (watchlistId: string, email: string) =>
    apiFetch<InvitationResponse>(`/lifestyle/watchlist/${watchlistId}/share`, {
      method: 'POST',
      body: JSON.stringify({ email })
    }),

  add: (dto: AddToWatchlistInput) =>
    apiFetch<WatchlistItem[]>('/lifestyle/watchlist', {
      method: 'POST',
      body: JSON.stringify(dto)
    }),

  import: (titles: string[]) =>
    apiFetch<ImportWatchlistResult>('/lifestyle/watchlist/import', {
      method: 'POST',
      body: JSON.stringify({ titles })
    }),

  updateItemStatus: (tmdbId: number, mediaType: string, status: WatchItemStatus) =>
    apiFetch<WatchlistItem>(`/lifestyle/watchlist/${tmdbId}/${mediaType}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    }),

  /**
   * Replaces the set of lists holding a title in one call, so the picker's
   * newly-checked and newly-unchecked boxes are applied together.
   */
  setItemLists: ({ tmdbId, mediaType, ...rest }: SetItemListsInput) =>
    apiFetch<WatchlistItem[]>(`/lifestyle/watchlist/${tmdbId}/${mediaType}/lists`, {
      method: 'PUT',
      body: JSON.stringify({ tmdbId, mediaType, ...rest })
    }),

  /** Applies one status to a hand-picked set of titles, across every list. */
  bulkUpdateStatus: (items: WatchlistItemRef[], status: WatchItemStatus) =>
    apiFetch<{ updated: number }>('/lifestyle/watchlist/items/status', {
      method: 'PATCH',
      body: JSON.stringify({ items, status })
    }),

  /** Removes a set of titles from one list, or from every list when omitted. */
  bulkRemove: (items: WatchlistItemRef[], watchlistId?: string) =>
    apiFetch<{ removed: number }>('/lifestyle/watchlist/items/remove', {
      method: 'POST',
      body: JSON.stringify({ items, watchlistId })
    }),

  remove: (tmdbId: number, mediaType: string, watchlistId?: string) => {
    const params = watchlistId ? `?watchlistId=${encodeURIComponent(watchlistId)}` : ''
    return apiFetch<void>(`/lifestyle/watchlist/${tmdbId}/${mediaType}${params}`, {
      method: 'DELETE'
    })
  },

  getLists: () => apiFetch<WatchlistListItem[]>('/lifestyle/watchlist/lists'),

  createList: (name: string) =>
    apiFetch<WatchlistListItem>('/lifestyle/watchlist/lists', {
      method: 'POST',
      body: JSON.stringify({ name })
    }),

  renameList: (id: string, name: string) =>
    apiFetch<WatchlistListItem>(`/lifestyle/watchlist/lists/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ name })
    }),

  deleteList: (id: string) =>
    apiFetch<void>(`/lifestyle/watchlist/lists/${id}`, { method: 'DELETE' }),

  /** Applies one status to every title in a list. Returns how many rows changed. */
  setListStatus: (id: string, status: WatchItemStatus) =>
    apiFetch<{ updated: number }>(`/lifestyle/watchlist/lists/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    })
}
