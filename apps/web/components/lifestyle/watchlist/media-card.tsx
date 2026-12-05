'use client'

import type { WatchItemStatus } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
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
import {
  Bookmark,
  Check,
  Clapperboard,
  Eye,
  Layers,
  Loader2,
  MoreHorizontal,
  Play,
  Plus,
  Star,
  Trash2
} from 'lucide-react'
import Image from 'next/image'
import { useId, useState } from 'react'
import { getVidyEmbedUrl } from './vidy-player'
import { STATUS_LABELS } from './watchlist-keys'

export interface CardMedia {
  id: number
  mediaType: string
  title: string
  overview?: string | null
  backdropUrl?: string | null
  posterUrl?: string | null
  releaseDate?: string | null
  voteAverage: number
}

export function StarRating({ value, className }: { value: number; className?: string }) {
  const score = value ? value.toFixed(1) : '0.0'
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-xs tabular-nums whitespace-nowrap',
        className || 'text-muted-foreground'
      )}
    >
      <Star className="size-3 fill-current" aria-hidden />
      <span className="sr-only">Rated </span>
      {score}
    </span>
  )
}

/** Small scrim label for use on top of a poster. */
const posterChip =
  'inline-flex h-6 items-center gap-1 rounded-md bg-black/70 px-2 text-xs font-medium text-white'

export function MediaBadge({ type }: { type: string }) {
  return <span className={posterChip}>{type === 'movie' ? 'Movie' : 'TV'}</span>
}

export function Poster({ url, title }: { url: string | null; title: string }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  return url && url !== failedUrl ? (
    <Image
      src={url}
      alt={title}
      fill
      className="h-full w-full object-cover"
      sizes="(max-width: 768px) 50vw, (max-width: 1200px) 25vw, 20vw"
      onError={() => setFailedUrl(url)}
    />
  ) : (
    <div className="flex h-full w-full items-center justify-center bg-surface-sunken text-muted-foreground">
      <Clapperboard className="size-6" aria-hidden />
    </div>
  )
}

/** Visual definition of each watch state, shared by the pill and the toggle. */
export const STATUS_META = {
  WANT_TO_WATCH: {
    label: STATUS_LABELS.WANT_TO_WATCH,
    short: 'Want',
    icon: Bookmark,
    tone: 'text-warning'
  },
  WATCHED: {
    label: STATUS_LABELS.WATCHED,
    short: 'Watched',
    icon: Eye,
    tone: 'text-success'
  }
} as const satisfies Record<
  WatchItemStatus,
  { label: string; short: string; icon: typeof Bookmark; tone: string }
>

const STATUS_ORDER: WatchItemStatus[] = ['WANT_TO_WATCH', 'WATCHED']

export function StatusPill({ status }: { status: WatchItemStatus }) {
  const meta = STATUS_META[status]
  const Icon = meta.icon
  return (
    <span className={posterChip}>
      <Icon className="size-3" aria-hidden />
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
        'inline-flex items-center rounded-lg bg-muted p-0.5',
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
                  'inline-flex items-center justify-center gap-1.5 rounded-md text-xs font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60',
                  size === 'sm' ? 'h-8 min-w-8 px-2' : 'h-8 px-3',
                  isActive
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:bg-card hover:text-foreground'
                )}
              >
                {isPending && isActive ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden />
                ) : (
                  <Icon className={cn('size-3.5 shrink-0', isActive && meta.tone)} aria-hidden />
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
  inList?: boolean
  /** How many of the user's lists hold this title. */
  listCount?: number
  listNames?: string[]
  isPending?: boolean
  onSave: () => void
  onInfo?: (trigger: HTMLButtonElement) => void
  onPlay?: (trigger: HTMLButtonElement) => void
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
  inList = false,
  listCount = 0,
  listNames,
  isPending = false,
  onSave,
  onPlay,
  onInfo,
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
  const [showOverview, setShowOverview] = useState(false)
  const overviewId = useId()

  return (
    <article
      aria-label={item.title}
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-xl border bg-card text-card-foreground transition-colors',
        selected && 'border-primary ring-2 ring-primary'
      )}
    >
      {onInfo && (
        <button
          type="button"
          aria-label={`View details for ${item.title}`}
          aria-haspopup="dialog"
          onClick={(event) => onInfo(event.currentTarget)}
          className="peer/info absolute inset-0 z-10 cursor-pointer outline-none"
        />
      )}
      <div className="watchlist-poster relative aspect-2/3 w-full overflow-hidden bg-surface-sunken">
        <Poster url={item.posterUrl ?? null} title={item.title} />

        {!onInfo && item.overview && (
          // Tap or Enter shows the synopsis; hover-capable pointers also get it on hover.
          <button
            type="button"
            aria-expanded={showOverview}
            aria-controls={overviewId}
            aria-label={`${showOverview ? 'Hide' : 'Show'} overview of ${item.title}`}
            onClick={() => setShowOverview((v) => !v)}
            className="absolute inset-0 z-10 cursor-pointer outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring"
          />
        )}

        {item.overview && (
          <div
            id={overviewId}
            className={cn(
              'watchlist-overview pointer-events-none absolute inset-0 z-20 flex flex-col justify-end bg-black/75 p-3 pb-12',
              showOverview ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            )}
          >
            <p className="line-clamp-6 text-xs leading-relaxed text-white">{item.overview}</p>
          </div>
        )}

        <div className="pointer-events-none absolute top-2 left-2 z-20 flex flex-col items-start gap-1.5">
          <MediaBadge type={item.mediaType} />
          {status && !inList && <StatusPill status={status} />}
        </div>

        {selectable && (
          <label
            className={cn(
              'absolute top-1 right-1 z-30 flex size-9 cursor-pointer items-center justify-center rounded-md transition-opacity has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring',
              selected
                ? 'opacity-100'
                : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100'
            )}
          >
            <input
              type="checkbox"
              className="sr-only"
              checked={selected}
              aria-label={`Select ${item.title}`}
              onChange={(e) => onSelectedChange?.(e.target.checked)}
            />
            <span
              aria-hidden
              className={cn(
                'flex size-6 items-center justify-center rounded-md border-2',
                selected
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-white bg-black/60 text-transparent'
              )}
            >
              <Check className="size-3.5" strokeWidth={3} />
            </span>
          </label>
        )}

        {isSaved && listCount > 0 && (
          <Tooltip delayDuration={200}>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label={`In ${listCount} list${listCount === 1 ? '' : 's'}. Edit lists`}
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  onEditLists()
                }}
                className={cn(
                  posterChip,
                  'absolute bottom-2 left-2 z-30 h-8 px-2.5 outline-none transition-colors hover:bg-black/85 focus-visible:ring-[3px] focus-visible:ring-ring'
                )}
              >
                <Layers className="size-3.5" aria-hidden />
                <span className="tabular-nums">{listCount}</span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">
              {listNames?.length ? `In ${listNames.join(', ')}` : `In ${listCount} lists`}
            </TooltipContent>
          </Tooltip>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3 peer-focus-visible/info:[&_h3]:underline peer-focus-visible/info:[&_h3]:underline-offset-4">
        <h3 className="line-clamp-2 min-h-10 text-sm font-medium leading-snug" title={item.title}>
          {item.title}
        </h3>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="tabular-nums">
            {item.releaseDate ? item.releaseDate.slice(0, 4) : 'N/A'}
          </span>
          <span aria-hidden>·</span>
          <StarRating value={item.voteAverage} />
        </div>

        {onPlay && getVidyEmbedUrl(item.id, item.mediaType) && (
          <Button
            size="sm"
            className="press relative z-20 mt-auto w-full"
            aria-label={`Watch ${item.title}`}
            onClick={(event) => onPlay(event.currentTarget)}
          >
            <Play data-icon="inline-start" aria-hidden />
            Watch
          </Button>
        )}

        <div className="pointer-events-none relative z-20 flex items-center gap-1 pt-2 [&>*]:pointer-events-auto">
          {isSaved ? (
            <>
              <StatusToggle status={status} isPending={isPending} onChange={onSetStatus} />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    className="ml-auto shrink-0 text-muted-foreground"
                    aria-label={`More actions for ${item.title}`}
                  >
                    <MoreHorizontal className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={onEditLists}>
                    <Layers className="size-3.5" />
                    Edit lists{listCount > 0 ? ` (${listCount})` : ''}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {onRemoveFromList && (
                    <DropdownMenuItem onClick={onRemoveFromList}>
                      <Trash2 className="size-3.5" />
                      Remove from {removeFromListLabel ?? 'this list'}
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem variant="destructive" onClick={onRemoveEverywhere}>
                    <Trash2 className="size-3.5" />
                    Remove from all lists
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <Button
              size="sm"
              variant="outline"
              className="press h-8 w-full gap-1.5 text-xs"
              disabled={isPending}
              aria-label={`Save ${item.title}`}
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                onSave()
              }}
            >
              {isPending ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
              ) : (
                <Plus className="size-3.5" aria-hidden />
              )}
              Save
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}

export function CardSkeletons() {
  const ids = Array.from({ length: 10 }, (_, i) => i)
  return (
    <div
      role="status"
      aria-label="Loading titles"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 xl:grid-cols-5"
    >
      {ids.map((id) => (
        <div key={id} className="flex h-full flex-col overflow-hidden rounded-xl border bg-card">
          <Skeleton className="aspect-2/3 w-full rounded-none" />
          <div className="flex flex-col gap-2 p-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-1 h-8 w-full rounded-md" />
          </div>
        </div>
      ))}
    </div>
  )
}
