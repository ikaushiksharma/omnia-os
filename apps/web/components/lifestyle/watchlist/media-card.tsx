import type { WatchItemStatus } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Card } from '@repo/ui/components/card'
import { Skeleton } from '@repo/ui/components/skeleton'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@repo/ui/components/tooltip'
import { Bookmark, Eye, Loader2, X } from 'lucide-react'
import Image from 'next/image'
import React from 'react'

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

/** Visual definition of each watch state, shared by the poster pill and the action buttons. */
const STATUS_META = {
  WANT_TO_WATCH: {
    label: 'Want to Watch',
    icon: Bookmark,
    pill: 'bg-amber-500/85 text-white border-amber-300/30',
    active: 'bg-amber-500 text-white hover:bg-amber-500/90 border-amber-500'
  },
  WATCHED: {
    label: 'Watched',
    icon: Eye,
    pill: 'bg-emerald-600/85 text-white border-emerald-300/30',
    active: 'bg-emerald-600 text-white hover:bg-emerald-600/90 border-emerald-600'
  }
} as const satisfies Record<
  WatchItemStatus,
  {
    label: string
    icon: typeof Bookmark
    pill: string
    active: string
  }
>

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

function StatusButton({
  status,
  isActive,
  isPending,
  onClick
}: {
  status: WatchItemStatus
  isActive: boolean
  isPending: boolean
  onClick: () => void
}) {
  const meta = STATUS_META[status]
  const Icon = meta.icon
  const label = isActive ? `Marked as ${meta.label}` : `Mark as ${meta.label}`
  return (
    <Tooltip delayDuration={200}>
      <TooltipTrigger asChild>
        <Button
          type="button"
          size="icon"
          variant="outline"
          disabled={isPending}
          aria-pressed={isActive}
          aria-label={label}
          className={`size-7 shrink-0 rounded-full ${
            isActive ? meta.active : 'text-muted-foreground hover:text-foreground'
          }`}
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            onClick()
          }}
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Icon className="h-3.5 w-3.5" />
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  )
}

export function MediaCard({
  item,
  inWatchlist,
  status,
  onAdd,
  onRemove,
  onSetStatus,
  isPending
}: {
  item: {
    id: number
    mediaType: string
    title: string
    overview?: string | null
    posterUrl?: string | null
    releaseDate?: string | null
    voteAverage: number
  }
  inWatchlist: boolean
  /** Current watch state; `null`/undefined when the title is not on any of the user's lists. */
  status?: WatchItemStatus | null
  /** Adds the title, pre-setting the state the user clicked. */
  onAdd?: (status: WatchItemStatus) => void
  onRemove: () => void
  onSetStatus?: (status: WatchItemStatus) => void
  isPending: boolean
}) {
  const currentStatus = inWatchlist ? (status ?? 'WANT_TO_WATCH') : null

  const handleStatusClick = (next: WatchItemStatus) => {
    if (!inWatchlist) {
      onAdd?.(next)
      return
    }
    if (currentStatus === next) return
    onSetStatus?.(next)
  }

  return (
    <Card className="group relative h-full py-0 flex flex-col gap-0 rounded-lg overflow-hidden transition-all hover:shadow-xl hover:-translate-y-1">
      <div className="relative w-full aspect-2/3 bg-muted overflow-hidden">
        <Poster url={item.posterUrl ?? null} title={item.title} />
        <div className="absolute top-2 left-2 z-10 flex flex-col items-start gap-1.5">
          <MediaBadge type={item.mediaType} />
          {currentStatus && <StatusPill status={currentStatus} />}
        </div>
        {inWatchlist && (
          <div className="absolute top-2 right-2 z-30">
            <Button
              size="icon"
              variant="secondary"
              disabled={isPending}
              className="h-7 w-7 rounded-full shadow-md bg-black/60 hover:bg-destructive text-white transition-opacity duration-300 sm:opacity-0 sm:group-hover:opacity-100 opacity-100"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                onRemove()
              }}
            >
              <X className="h-3.5 w-3.5" />
              <span className="sr-only">Remove from watchlist</span>
            </Button>
          </div>
        )}
        <div className="absolute inset-0 bg-black/60 opacity-0 transition-opacity duration-300 group-hover:opacity-100 flex flex-col justify-end p-3 z-20 pointer-events-none">
          {item.overview && (
            <p className="line-clamp-6 text-xs leading-relaxed text-white/90 drop-shadow-sm">
              {item.overview}
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-between p-3 gap-1 bg-card">
        <span className="font-semibold leading-tight line-clamp-2 min-h-10" title={item.title}>
          {item.title}
        </span>
        <div className="mt-1 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="text-xs text-muted-foreground">
              {item.releaseDate ? item.releaseDate.slice(0, 4) : 'N/A'}
            </span>
            <StarRating value={item.voteAverage} />
          </div>
          <TooltipProvider disableHoverableContent>
            <div className="flex shrink-0 items-center gap-1">
              <StatusButton
                status="WANT_TO_WATCH"
                isActive={currentStatus === 'WANT_TO_WATCH'}
                isPending={isPending}
                onClick={() => handleStatusClick('WANT_TO_WATCH')}
              />
              <StatusButton
                status="WATCHED"
                isActive={currentStatus === 'WATCHED'}
                isPending={isPending}
                onClick={() => handleStatusClick('WATCHED')}
              />
            </div>
          </TooltipProvider>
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
            <div className="flex justify-between items-center gap-2 mt-1">
              <Skeleton className="h-3 w-16" />
              <div className="flex shrink-0 items-center gap-1">
                <Skeleton className="size-7 rounded-full" />
                <Skeleton className="size-7 rounded-full" />
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  )
}
