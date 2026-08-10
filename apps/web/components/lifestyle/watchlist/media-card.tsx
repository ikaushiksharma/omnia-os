'use client'

import type { WatchItemStatus } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Card } from '@repo/ui/components/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@repo/ui/components/dropdown-menu'
import { Skeleton } from '@repo/ui/components/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@repo/ui/components/tooltip'
import { cn } from '@repo/ui/lib/utils'
import { Bookmark, Check, Eye, Layers, Loader2, MoreHorizontal, Plus, Trash2 } from 'lucide-react'
import Image from 'next/image'
import { STATUS_LABELS } from './watchlist-keys'

export interface CardMedia {
  id: number
  mediaType: string
  title: string
  overview?: string | null
  posterUrl?: string | null
  releaseDate?: string | null
  voteAverage: number
}

export function StarRating({ value, className }: { value: number; className?: string }) {
  const pct = Math.round((value / 10) * 100)
  return (
    <span
      className={`text-xs tabular-nums whitespace-nowrap ${className || 'text-muted-foreground'}`}
    >
      ★ {value?.toFixed(1) || 0}
      {/* The percentage only fits once the grid widens; the score alone carries the card. */}
      <span className="ml-1 hidden opacity-50 xl:inline">({pct}%)</span>
    </span>
  )
}

export function MediaBadge({ type }: { type: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide shadow-sm backdrop-blur-md ${
        type === 'movie'
          ? 'bg-blue-500/80 text-white border border-blue-400/30'
          : 'bg-purple-500/80 text-white border border-purple-400/30'
      }`}
    >
      {type === 'movie' ? 'Movie' : 'TV'}
    </span>
  )
}

export function Poster({ url, title }: { url: string | null; title: string }) {
  return url ? (
    <Image
      src={url}
      alt={title}
      fill
      className="object-cover h-full w-full transition-transform duration-500 group-hover:scale-105"
      sizes="(max-width: 768px) 50vw, (max-width: 1200px) 25vw, 20vw"
    />
  ) : (
    <div className="flex h-full w-full items-center justify-center text-2xl text-muted-foreground bg-muted transition-transform duration-500 group-hover:scale-105">
      🎬
    </div>
  )
}

/** Visual definition of each watch state, shared by the pill and the toggle. */
export const STATUS_META = {
  WANT_TO_WATCH: {
    label: STATUS_LABELS.WANT_TO_WATCH,
    short: 'Want',
    icon: Bookmark,
    pill: 'bg-amber-500/85 text-white border-amber-300/30',
    active: 'bg-amber-500 text-white shadow-sm'
  },
  WATCHED: {
    label: STATUS_LABELS.WATCHED,
    short: 'Watched',
    icon: Eye,
    pill: 'bg-emerald-600/85 text-white border-emerald-300/30',
    active: 'bg-emerald-600 text-white shadow-sm'
  }
} as const satisfies Record<
  WatchItemStatus,
  { label: string; short: string; icon: typeof Bookmark; pill: string; active: string }
>

const STATUS_ORDER: WatchItemStatus[] = ['WANT_TO_WATCH', 'WATCHED']

export function StatusPill({ status }: { status: WatchItemStatus }) {
  const meta = STATUS_META[status]
  const Icon = meta.icon
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold shadow-sm backdrop-blur-md ${meta.pill}`}
    >
      <Icon className="h-3 w-3" />
      {meta.label}
    </span>
  )
}

/**
 * Both states are on screen at once and the inactive one is the click target,
 * so the control never has to be read as "this is what you have" and "this is
 * what pressing me does" at the same time.
 */
export function StatusToggle({
  status,
  disabled,
  isPending,
  onChange,
  size = 'sm'
}: {
  status: WatchItemStatus
  disabled?: boolean
  isPending?: boolean
  onChange: (next: WatchItemStatus) => void
  size?: 'sm' | 'md'
}) {
  return (
    <fieldset
      aria-label="Watch status"
      className={cn(
        'inline-flex items-center rounded-full bg-muted p-0.5',
        size === 'sm' ? 'gap-0.5' : 'gap-1'
      )}
    >
      {STATUS_ORDER.map((option) => {
        const meta = STATUS_META[option]
        const Icon = meta.icon
        const isActive = status === option
        return (
          <Tooltip key={option} delayDuration={300}>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-pressed={isActive}
                aria-label={meta.label}
                disabled={disabled || isPending}
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  if (!isActive) onChange(option)
                }}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full font-medium transition-colors disabled:opacity-60',
                  size === 'sm' ? 'px-2 py-1 text-[11px]' : 'px-3 py-1.5 text-xs',
                  isActive
                    ? meta.active
                    : 'text-muted-foreground hover:text-foreground hover:bg-background/60'
                )}
              >
                {isPending && isActive ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Icon className="h-3 w-3 shrink-0" />
                )}
                <span className={size === 'sm' ? 'hidden sm:inline' : ''}>{meta.short}</span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">
              {isActive ? meta.label : `Mark as ${meta.label.toLowerCase()}`}
            </TooltipContent>
          </Tooltip>
        )
      })}
    </fieldset>
  )
}

interface MediaCardProps {
  item: CardMedia
  /** `null` when the title is on none of the user's lists. */
  status: WatchItemStatus | null
  /** How many of the user's lists hold this title. */
  listCount?: number
  listNames?: string[]
  isPending?: boolean
  onSave: () => void
  onEditLists: () => void
  onSetStatus: (status: WatchItemStatus) => void
  /** Present only inside one of the user's own lists. */
  onRemoveFromList?: () => void
  removeFromListLabel?: string
  onRemoveEverywhere: () => void
  selectable?: boolean
  selected?: boolean
  onSelectedChange?: (next: boolean) => void
}

export function MediaCard({
  item,
  status,
  listCount = 0,
  listNames,
  isPending = false,
  onSave,
  onEditLists,
  onSetStatus,
  onRemoveFromList,
  removeFromListLabel,
  onRemoveEverywhere,
  selectable = false,
  selected = false,
  onSelectedChange
}: MediaCardProps) {
  const isSaved = status !== null

  return (
    <Card
      className={cn(
        'group relative h-full py-0 flex flex-col gap-0 rounded-lg overflow-hidden transition-all hover:shadow-xl hover:-translate-y-1',
        selected && 'ring-2 ring-foreground ring-offset-2 ring-offset-background'
      )}
    >
      <div className="relative w-full aspect-2/3 bg-muted overflow-hidden">
        <Poster url={item.posterUrl ?? null} title={item.title} />

        <div className="absolute top-2 left-2 z-10 flex flex-col items-start gap-1.5">
          <MediaBadge type={item.mediaType} />
          {status && <StatusPill status={status} />}
        </div>

        {selectable && (
          <div className="absolute top-2 right-2 z-30">
            <button
              type="button"
              aria-pressed={selected}
              aria-label={selected ? `Deselect ${item.title}` : `Select ${item.title}`}
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                onSelectedChange?.(!selected)
              }}
              className={cn(
                'flex h-6 w-6 items-center justify-center rounded-md border shadow-sm transition-all',
                selected
                  ? 'bg-foreground border-foreground text-background opacity-100'
                  : 'bg-black/50 border-white/60 text-transparent backdrop-blur-sm opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
                // Hover cannot be relied on for touch, so the box stays put there.
                'max-sm:opacity-100'
              )}
            >
              <Check className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {isSaved && listCount > 0 && (
          <Tooltip delayDuration={200}>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  onEditLists()
                }}
                className="absolute bottom-2 left-2 z-30 inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm backdrop-blur-md transition-colors hover:bg-black/80"
              >
                <Layers className="h-3 w-3" />
                {listCount}
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">
              {listNames?.length ? `In ${listNames.join(', ')}` : `In ${listCount} lists`}
            </TooltipContent>
          </Tooltip>
        )}

        <div className="absolute inset-0 bg-black/60 opacity-0 transition-opacity duration-300 group-hover:opacity-100 flex flex-col justify-end p-3 pb-10 z-20 pointer-events-none">
          {item.overview && (
            <p className="line-clamp-5 text-xs leading-relaxed text-white/90 drop-shadow-sm">
              {item.overview}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3 gap-1 bg-card">
        <span className="font-semibold leading-tight line-clamp-2 min-h-10" title={item.title}>
          {item.title}
        </span>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{item.releaseDate ? item.releaseDate.slice(0, 4) : 'N/A'}</span>
          <StarRating value={item.voteAverage} />
        </div>

        <div className="mt-2 flex items-center gap-1">
          {isSaved ? (
            <>
              <StatusToggle status={status} isPending={isPending} onChange={onSetStatus} />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="ml-auto size-7 shrink-0 text-muted-foreground"
                    aria-label={`More actions for ${item.title}`}
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={onEditLists}>
                    <Layers className="h-3.5 w-3.5" />
                    Edit lists{listCount > 0 ? ` (${listCount})` : ''}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {onRemoveFromList && (
                    <DropdownMenuItem onClick={onRemoveFromList}>
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove from {removeFromListLabel ?? 'this list'}
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem variant="destructive" onClick={onRemoveEverywhere}>
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove from all lists
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <Button
              size="sm"
              variant="outline"
              className="h-7 w-full gap-1.5 text-xs"
              disabled={isPending}
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                onSave()
              }}
            >
              {isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              Save
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}

export function CardSkeletons() {
  const ids = Array.from({ length: 10 }, (_, i) => i)
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
      {ids.map((id) => (
        <Card key={id} className="h-full py-0 flex flex-col gap-0 rounded-lg overflow-hidden">
          <Skeleton className="w-full aspect-2/3 rounded-none" />
          <div className="flex flex-col p-3 gap-2 bg-card">
            <div className="flex flex-col gap-1">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-1 h-7 w-full rounded-full" />
          </div>
        </Card>
      ))}
    </div>
  )
}
