export interface TmdbMediaItem {
  id: number
  title?: string
  name?: string
  original_title?: string
  original_name?: string
  overview: string
  media_type: string
  adult: boolean
  original_language: string
  genre_ids: number[]
  popularity: number
  release_date?: string
  first_air_date?: string
  vote_average: number
  vote_count: number
  video?: boolean
  poster_path: string | null
  backdrop_path: string | null
}

export type TmdbTrendingItem = TmdbMediaItem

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

export type TrendingItem = MediaItem
export type SearchResultItem = MediaItem

export interface TmdbPaginatedResponse {
  page: number
  total_pages: number
  total_results: number
  results: TmdbMediaItem[]
}

export interface PaginatedMediaItems {
  page: number
  total_pages: number
  total_results: number
  results: MediaItem[]
}

export interface TmdbTitleDetails {
  overview: string
  backdrop_path: string | null
  genres: { name: string }[]
  vote_average: number
  vote_count: number
  runtime?: number | null
  status?: string
  seasons?: { season_number: number; name: string }[]
  belongs_to_collection?: { id: number; name: string } | null
  credits?: {
    cast: { credit_id: string; name: string; character: string; profile_path: string | null }[]
  }
  images?: { logos: { file_path: string }[] }
  videos?: { results: { site: string; type: string; key: string; official: boolean }[] }
  release_dates?: {
    results: { iso_3166_1: string; release_dates: { certification: string }[] }[]
  }
  content_ratings?: { results: { iso_3166_1: string; rating: string }[] }
}

export interface TmdbSeasonDetails {
  episodes: {
    id: number
    episode_number: number
    season_number: number
    name: string
    overview: string
    air_date: string | null
    runtime: number | null
    still_path: string | null
  }[]
}

export interface TmdbCollectionDetails {
  name: string
  parts: { id: number; title: string; poster_path: string | null; release_date: string }[]
}
