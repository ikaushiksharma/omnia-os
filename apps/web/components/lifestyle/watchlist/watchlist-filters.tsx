'use client'

import type { WatchItemStatus, WatchlistStatusCounts } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@repo/ui/components/dropdown-menu'
import { cn } from '@repo/ui/lib/utils'
import { ArrowDownWideNarrow, ArrowUpNarrowWide, SlidersHorizontal } from 'lucide-react'
import type React from 'react'
import { STATUS_META } from './media-card'

export type WatchlistSort = 'createdAt' | 'voteAverage' | 'popularity'
export type WatchlistOrder = 'asc' | 'desc'

export interface WatchlistFilters {
  sortBy: WatchlistSort
  order: WatchlistOrder
  genres: number[]
  mediaType?: 'movie' | 'tv'
  /** Undefined shows both watch states. */
  status?: WatchItemStatus
}

export const DEFAULT_FILTERS: WatchlistFilters = {
  sortBy: 'createdAt',
  order: 'desc',
  genres: [],
  mediaType: undefined,
  status: undefined
}

const SORT_OPTIONS: { value: WatchlistSort; label: string }[] = [
  { value: 'createdAt', label: 'Date added' },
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

/** Whether anything narrows the grid. Sort order alone does not. */
export function hasActiveFilters(f: WatchlistFilters): boolean {
  return f.genres.length > 0 || f.mediaType !== undefined || f.status !== undefined
}

export function isDefaultFilters(f: WatchlistFilters): boolean {
  return (
    f.sortBy === DEFAULT_FILTERS.sortBy && f.order === DEFAULT_FILTERS.order && !hasActiveFilters(f)
  )
}

/**
 * The primary way to move through a list. Each option carries its own count so
 * the split between "still to watch" and "seen" is legible before clicking.
 */
export function StatusFilter({
  value,
  counts,
  onChange
}: {
  value: WatchItemStatus | undefined
  counts: WatchlistStatusCounts | undefined
  onChange: (next: WatchItemStatus | undefined) => void
}) {
  const wantToWatch = counts?.wantToWatch ?? 0
  const watched = counts?.watched ?? 0
  const options: { key: WatchItemStatus | undefined; label: string; count: number }[] = [
    { key: undefined, label: 'All', count: wantToWatch + watched },
    { key: 'WANT_TO_WATCH', label: STATUS_META.WANT_TO_WATCH.label, count: wantToWatch },
    { key: 'WATCHED', label: STATUS_META.WATCHED.label, count: watched }
  ]

  return (
    <fieldset
      aria-label="Filter by watch status"
      className="inline-flex items-center gap-0.5 rounded-lg bg-muted p-0.5"
    >
      {options.map((option) => {
        const isActive = value === option.key
        return (
          <button
            key={option.label}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(option.key)}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
              isActive
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {option.label}
            <span className="tabular-nums text-muted-foreground">{option.count}</span>
          </button>
        )
      })}
    </fieldset>
  )
}

interface Props {
  filters: WatchlistFilters
  onChange: (filters: WatchlistFilters) => void
  totalItems?: number
  /** Rendered at the end of the row, e.g. the list actions menu. */
  action?: React.ReactNode
}

/**
 * Sort, media type and genre collapse into two dropdowns. The previous bar
 * spent two full rows on fourteen always-visible genre chips.
 */
export function WatchlistFiltersBar({ filters, onChange, totalItems, action }: Props) {
  const activeSort = SORT_OPTIONS.find((o) => o.value === filters.sortBy)
  const OrderIcon = filters.order === 'desc' ? ArrowDownWideNarrow : ArrowUpNarrowWide
  const narrowingCount = filters.genres.length + (filters.mediaType ? 1 : 0)

  const setGenre = (id: number, checked: boolean) => {
    onChange({
      ...filters,
      genres: checked ? [...filters.genres, id] : filters.genres.filter((g) => g !== id)
    })
  }

  return (
    <fieldset className="watchlist-filter-bar watchlist-glass mb-4 flex min-w-0 flex-wrap items-center gap-2 rounded-xl border p-2">
      <legend className="sr-only">Watchlist filters</legend>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="press h-11 sm:h-8">
            <OrderIcon data-icon="inline-start" aria-hidden />
            <span className="sr-only">Sort by </span>
            {activeSort?.label ?? 'Sort'}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuLabel>Sort by</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={filters.sortBy}
            onValueChange={(value) => onChange({ ...filters, sortBy: value as WatchlistSort })}
          >
            {SORT_OPTIONS.map((option) => (
              <DropdownMenuRadioItem key={option.value} value={option.value}>
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuRadioGroup
            value={filters.order}
            onValueChange={(value) => onChange({ ...filters, order: value as WatchlistOrder })}
          >
            <DropdownMenuRadioItem value="desc">Descending</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="asc">Ascending</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant={narrowingCount > 0 ? 'default' : 'outline'}
            size="sm"
            className="press h-11 sm:h-8"
          >
            <SlidersHorizontal data-icon="inline-start" aria-hidden />
            Filters
            {narrowingCount > 0 && (
              <span className="rounded-full bg-primary-foreground px-1.5 text-xs font-semibold text-primary tabular-nums">
                {narrowingCount}
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-[70vh] overflow-y-auto">
          <DropdownMenuLabel>Type</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={filters.mediaType ?? 'all'}
            onValueChange={(value) =>
              onChange({
                ...filters,
                mediaType: value === 'all' ? undefined : (value as 'movie' | 'tv')
              })
            }
          >
            <DropdownMenuRadioItem value="all">All</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="movie">Movies</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="tv">TV shows</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>Genres</DropdownMenuLabel>
          {GENRES.map((genre) => (
            <DropdownMenuCheckboxItem
              key={genre.id}
              checked={filters.genres.includes(genre.id)}
              onCheckedChange={(checked) => setGenre(genre.id, checked)}
              onSelect={(e) => e.preventDefault()}
            >
              {genre.name}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {narrowingCount > 0 && (
        <Button
          variant="ghost"
          size="sm"
          className="press h-11 sm:h-8"
          onClick={() => onChange({ ...filters, genres: [], mediaType: undefined })}
        >
          Clear
        </Button>
      )}

      <div className="ml-auto flex shrink-0 items-center gap-2">
        {totalItems !== undefined && (
          <span className="text-xs text-muted-foreground tabular-nums">
            {totalItems.toLocaleString()} item{totalItems !== 1 ? 's' : ''}
          </span>
        )}
        {action}
      </div>
    </fieldset>
  )
}
