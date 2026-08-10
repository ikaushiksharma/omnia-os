'use client'

import { cn } from '@repo/ui/lib/utils'
import { ChevronDown, ChevronUp } from 'lucide-react'
import type React from 'react'

export type WatchlistSort = 'createdAt' | 'voteAverage' | 'popularity'
export type WatchlistOrder = 'asc' | 'desc'

export interface WatchlistFilters {
  sortBy: WatchlistSort
  order: WatchlistOrder
  genres: number[]
  mediaType?: 'movie' | 'tv'
}

export const DEFAULT_FILTERS: WatchlistFilters = {
  sortBy: 'createdAt',
  order: 'desc',
  genres: [],
  mediaType: undefined
}

const SORT_OPTIONS: { value: WatchlistSort; label: string }[] = [
  { value: 'createdAt', label: 'Date Added' },
  { value: 'voteAverage', label: 'Rating' },
  { value: 'popularity', label: 'Popularity' }
]

const GENRES: { id: number; name: string }[] = [
  { id: 28, name: 'Action' },
  { id: 12, name: 'Adventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentary' },
  { id: 18, name: 'Drama' },
  { id: 14, name: 'Fantasy' },
  { id: 27, name: 'Horror' },
  { id: 9648, name: 'Mystery' },
  { id: 10749, name: 'Romance' },
  { id: 878, name: 'Sci-Fi' },
  { id: 53, name: 'Thriller' },
  { id: 37, name: 'Western' }
]

export function isDefaultFilters(f: WatchlistFilters) {
  return (
    f.sortBy === DEFAULT_FILTERS.sortBy &&
    f.order === DEFAULT_FILTERS.order &&
    f.genres.length === 0 &&
    f.mediaType === undefined
  )
}

interface Props {
  filters: WatchlistFilters
  onChange: (filters: WatchlistFilters) => void
  totalItems?: number
  /** Rendered at the end of the sort row, e.g. the bulk status menu. */
  action?: React.ReactNode
}

export function WatchlistFiltersBar({ filters, onChange, totalItems, action }: Props) {
  const toggleSort = (field: WatchlistSort) => {
    if (filters.sortBy === field) {
      onChange({ ...filters, order: filters.order === 'desc' ? 'asc' : 'desc' })
    } else {
      onChange({ ...filters, sortBy: field, order: 'desc' })
    }
  }

  const toggleGenre = (id: number) => {
    const next = filters.genres.includes(id)
      ? filters.genres.filter((g) => g !== id)
      : [...filters.genres, id]
    onChange({ ...filters, genres: next })
  }

  const toggleMediaType = (type: 'movie' | 'tv') => {
    onChange({ ...filters, mediaType: filters.mediaType === type ? undefined : type })
  }

  const hasActiveFilters = filters.genres.length > 0 || filters.mediaType !== undefined

  return (
    <div className="flex flex-col gap-2 mb-5">
      {/* Row 1: Sort + media type + count */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-muted-foreground font-medium shrink-0">Sort:</span>
        {SORT_OPTIONS.map((opt) => {
          const active = filters.sortBy === opt.value
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => toggleSort(opt.value)}
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors',
                active
                  ? 'bg-foreground text-background'
                  : 'bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80'
              )}
            >
              {opt.label}
              {active &&
                (filters.order === 'desc' ? (
                  <ChevronDown className="h-3 w-3" />
                ) : (
                  <ChevronUp className="h-3 w-3" />
                ))}
            </button>
          )
        })}

        <div className="w-px h-4 bg-border mx-1 shrink-0" />

        {(['movie', 'tv'] as const).map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => toggleMediaType(type)}
            className={cn(
              'rounded-full px-3 py-1 text-xs font-medium transition-colors',
              filters.mediaType === type
                ? type === 'movie'
                  ? 'bg-blue-500/80 text-white'
                  : 'bg-purple-500/80 text-white'
                : 'bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80'
            )}
          >
            {type === 'movie' ? 'Movies' : 'TV Shows'}
          </button>
        ))}

        <div className="ml-auto flex items-center gap-2 shrink-0">
          {totalItems !== undefined && (
            <span className="text-xs text-muted-foreground">
              {totalItems.toLocaleString()} item{totalItems !== 1 ? 's' : ''}
            </span>
          )}
          {action}
        </div>
      </div>

      {/* Row 2: Genre tags */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-muted-foreground font-medium shrink-0">Genres:</span>
        {GENRES.map((genre) => {
          const active = filters.genres.includes(genre.id)
          return (
            <button
              key={genre.id}
              type="button"
              onClick={() => toggleGenre(genre.id)}
              className={cn(
                'rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors border',
                active
                  ? 'bg-foreground text-background border-foreground'
                  : 'bg-transparent text-muted-foreground border-border hover:border-foreground/40 hover:text-foreground'
              )}
            >
              {genre.name}
            </button>
          )
        })}
        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => onChange({ ...filters, genres: [], mediaType: undefined })}
            className="text-xs text-muted-foreground hover:text-foreground underline ml-1"
          >
            Clear filters
          </button>
        )}
      </div>
    </div>
  )
}
