'use client'

import { watchlistApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@repo/ui/components/dialog'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@repo/ui/components/select'
import { Skeleton } from '@repo/ui/components/skeleton'
import { useQuery } from '@tanstack/react-query'
import { Film, Play, Star, UserRound, X } from 'lucide-react'
import Image from 'next/image'
import { type RefObject, useRef, useState } from 'react'
import type { CardMedia } from './media-card'
import { VideoPlayerDialog } from './video-player-dialog'
import { type EpisodeTarget, getVidyEmbedUrl } from './vidy-player'

const metadataStaleTime = 15 * 60 * 1000

interface MediaInfoDialogProps {
  item: CardMedia | null
  onClose: () => void
  returnFocusTo: RefObject<HTMLButtonElement | null>
}

export function MediaInfoDialog({ item, onClose, returnFocusTo }: MediaInfoDialogProps) {
  return (
    <Dialog open={item !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        className="isolate block gap-0 overflow-x-hidden bg-background p-0 sm:max-w-4xl"
        showCloseButton={false}
        onCloseAutoFocus={(event) => {
          if (returnFocusTo.current?.isConnected) {
            event.preventDefault()
            returnFocusTo.current.focus()
          }
        }}
      >
        <DialogClose asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Close details"
            className="absolute top-3 right-3 z-10"
          >
            <X aria-hidden />
          </Button>
        </DialogClose>
        {item && <MediaInfo key={`${item.mediaType}-${item.id}`} item={item} />}
      </DialogContent>
    </Dialog>
  )
}

function MediaInfo({ item }: { item: CardMedia }) {
  const [selectedSeason, setSelectedSeason] = useState<number>()
  const [playback, setPlayback] = useState<{ episode?: EpisodeTarget } | null>(null)
  const playerTrigger = useRef<HTMLButtonElement | null>(null)
  const mediaType = item.mediaType === 'tv' || item.mediaType === 'movie' ? item.mediaType : null
  const canPlay = Boolean(getVidyEmbedUrl(item.id, item.mediaType))

  const details = useQuery({
    queryKey: ['watchlist', 'title-details', mediaType, item.id],
    queryFn: () => {
      if (!mediaType) throw new Error('Unsupported media type')
      return watchlistApi.getTitleDetails(mediaType, item.id)
    },
    enabled: canPlay,
    staleTime: metadataStaleTime
  })
  const data = details.data
  const seasons = data?.seasons ?? []
  const season =
    selectedSeason ?? seasons.find((entry) => entry.number > 0)?.number ?? seasons[0]?.number
  const episodes = useQuery({
    queryKey: ['watchlist', 'season-details', item.id, season],
    queryFn: () => (season === undefined ? [] : watchlistApi.getSeasonDetails(item.id, season)),
    enabled: mediaType === 'tv' && season !== undefined,
    staleTime: metadataStaleTime
  })
  const collectionId = data?.collection?.id
  const collection = useQuery({
    queryKey: ['watchlist', 'collection-details', collectionId],
    queryFn: () =>
      collectionId === undefined ? null : watchlistApi.getCollectionDetails(collectionId),
    enabled: collectionId !== undefined,
    staleTime: metadataStaleTime
  })

  const backdrop = data?.backdropUrl || item.backdropUrl || item.posterUrl
  const overview = data?.overview || item.overview
  const score = data ? (data.voteCount > 0 ? data.voteAverage : 0) : item.voteAverage
  const regularSeasonCount = seasons.filter((entry) => entry.number > 0).length
  const facts = {
    year: item.releaseDate?.slice(0, 4),
    runtime: data?.runtime ? `${data.runtime} min` : null,
    seasons:
      mediaType === 'tv' && regularSeasonCount > 0
        ? `${regularSeasonCount} ${regularSeasonCount === 1 ? 'season' : 'seasons'}`
        : null,
    status: mediaType === 'tv' ? data?.status : null,
    certification: data?.certification
  }
  const today = new Date().toISOString().slice(0, 10)
  const firstEpisode = episodes.data?.find(
    (episode) =>
      (!episode.airDate || episode.airDate <= today) &&
      getVidyEmbedUrl(item.id, item.mediaType, episode)
  )

  function play(trigger: HTMLButtonElement, episode?: EpisodeTarget) {
    playerTrigger.current = trigger
    setPlayback({ episode })
  }

  return (
    <>
      <header className="relative flex min-h-64 items-end overflow-hidden bg-muted sm:min-h-96">
        {backdrop && (
          <Image
            src={backdrop}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, 896px"
            className="object-cover object-[center_35%]"
          />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-background from-3% via-background/55 via-46% to-transparent" />
        <div className="relative w-full space-y-3 px-5 pt-24 pb-3 sm:px-8">
          <DialogTitle className="text-3xl leading-tight font-bold text-balance sm:text-5xl">
            {data?.logoUrl ? (
              <>
                <span className="sr-only">{item.title}</span>
                <Image
                  src={data.logoUrl}
                  alt=""
                  width={360}
                  height={120}
                  className="h-auto max-h-28 w-auto max-w-[75%] object-contain object-left-bottom sm:max-w-90"
                />
              </>
            ) : (
              item.title
            )}
          </DialogTitle>
          {Boolean(data?.genres.length) && (
            <p className="text-sm text-muted-foreground">{data?.genres.join(' · ')}</p>
          )}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            {score > 0 && (
              <span className="inline-flex items-center gap-1.5 tabular-nums" title="TMDB rating">
                <Star className="size-3.5 fill-current text-amber-400" aria-hidden />
                {score.toFixed(1)}/10 <span className="sr-only">on TMDB</span>
              </span>
            )}
            {Object.entries(facts).map(
              ([key, fact]) =>
                fact && (
                  <span key={key} className="text-muted-foreground">
                    {fact}
                  </span>
                )
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {canPlay && (
              <Button
                disabled={
                  mediaType === 'tv' && season !== undefined && !firstEpisode && !episodes.isError
                }
                onClick={(event) => play(event.currentTarget, firstEpisode)}
              >
                <Play aria-hidden />
                {firstEpisode ? `Play S${firstEpisode.season} E${firstEpisode.number}` : 'Play'}
              </Button>
            )}
            {data?.trailerKey && (
              <Button asChild variant="outline">
                <a
                  href={`https://www.youtube.com/watch?v=${data.trailerKey}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Trailer on YouTube, opens in a new tab"
                >
                  <Film aria-hidden />
                  Trailer
                </a>
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="space-y-7 px-5 pt-3 pb-7 sm:px-8">
        {overview && (
          <p className="max-w-[72ch] text-sm leading-relaxed text-muted-foreground">{overview}</p>
        )}
        {canPlay && details.isPending && (
          <div role="status">
            <span className="sr-only">Loading details…</span>
            <div aria-hidden className="flex flex-col gap-3">
              {!overview && (
                <div className="flex max-w-xl flex-col gap-2">
                  <Skeleton className="h-3 w-full motion-reduce:animate-none" />
                  <Skeleton className="h-3 w-4/5 motion-reduce:animate-none" />
                </div>
              )}
              <Skeleton className="h-5 w-24 motion-reduce:animate-none" />
              {mediaType === 'tv' ? <EpisodeSkeletons /> : <PortraitSkeletons />}
            </div>
          </div>
        )}
        {details.isError && !data && (
          <InfoRetry message="Couldn’t load more details." retry={() => void details.refetch()} />
        )}

        {mediaType === 'tv' && data && (
          <section aria-labelledby="watchlist-episodes-heading" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id="watchlist-episodes-heading" className="text-lg font-semibold">
                Episodes
              </h3>
              {seasons.length > 0 && (
                <Select
                  value={String(season)}
                  onValueChange={(value) => setSelectedSeason(Number(value))}
                >
                  <SelectTrigger aria-label="Season" className="max-w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent position="item-aligned">
                    <SelectGroup>
                      {seasons.map((entry) => (
                        <SelectItem key={entry.number} value={String(entry.number)}>
                          {entry.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              )}
            </div>
            {season !== undefined && episodes.isPending && (
              <div role="status">
                <span className="sr-only">Loading episodes…</span>
                <EpisodeSkeletons />
              </div>
            )}
            {episodes.isError && !episodes.data && (
              <InfoRetry
                message="Couldn’t load this season."
                retry={() => void episodes.refetch()}
              />
            )}
            {(season === undefined || episodes.data?.length === 0) && (
              <p className="text-sm text-muted-foreground">No episodes listed.</p>
            )}
            {Boolean(episodes.data?.length) && (
              <ol className="divide-y overflow-hidden rounded-xl border">
                {episodes.data?.map((episode) => {
                  const upcoming = Boolean(episode.airDate && episode.airDate > today)
                  const playable =
                    !upcoming && Boolean(getVidyEmbedUrl(item.id, item.mediaType, episode))
                  return (
                    <li key={episode.id} className="flex items-start gap-2.5 px-3 py-3 sm:gap-4">
                      <span className="w-5 shrink-0 pt-1 text-center text-sm text-muted-foreground tabular-nums">
                        {episode.number}
                      </span>
                      <div className="relative aspect-video w-18 shrink-0 overflow-hidden rounded-md bg-muted sm:w-32">
                        {episode.stillUrl ? (
                          <Image
                            src={episode.stillUrl}
                            alt=""
                            fill
                            sizes="(max-width: 640px) 72px, 128px"
                            className="object-cover"
                          />
                        ) : (
                          <Film
                            aria-hidden
                            className="absolute inset-0 m-auto size-4 text-muted-foreground"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm leading-snug font-medium">{episode.title}</h4>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {[
                            episode.airDate,
                            episode.runtime && `${episode.runtime} min`,
                            upcoming && 'Upcoming'
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                        {episode.overview && (
                          <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                            {episode.overview}
                          </p>
                        )}
                      </div>
                      {playable && (
                        <Button
                          size="icon-sm"
                          variant="outline"
                          aria-label={`Play S${episode.season} E${episode.number} ${episode.title}`}
                          onClick={(event) => play(event.currentTarget, episode)}
                        >
                          <Play aria-hidden />
                        </Button>
                      )}
                    </li>
                  )
                })}
              </ol>
            )}
          </section>
        )}

        {Boolean(data?.cast.length) && (
          <section aria-labelledby="watchlist-cast-heading" className="space-y-3">
            <h3 id="watchlist-cast-heading" className="text-lg font-semibold">
              Cast
            </h3>
            <ul className="flex gap-3 overflow-x-auto pb-2">
              {data?.cast.map((person) => (
                <li key={person.id} className="w-22 shrink-0 sm:w-27">
                  <div className="relative mb-2 aspect-2/3 overflow-hidden rounded-lg bg-muted">
                    {person.profileUrl ? (
                      <Image
                        src={person.profileUrl}
                        alt=""
                        fill
                        sizes="108px"
                        className="object-cover"
                      />
                    ) : (
                      <UserRound
                        aria-hidden
                        className="absolute inset-0 m-auto size-7 text-muted-foreground"
                      />
                    )}
                  </div>
                  <p className="text-xs leading-snug font-medium">{person.name}</p>
                  <p className="mt-0.5 text-xs leading-snug text-muted-foreground">
                    {person.character}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {data?.collection && (
          <section aria-labelledby="watchlist-collection-heading" className="space-y-3">
            <h3 id="watchlist-collection-heading" className="text-lg font-semibold">
              {data.collection.name}
            </h3>
            {collection.isPending && (
              <div role="status">
                <span className="sr-only">Loading collection…</span>
                <PortraitSkeletons />
              </div>
            )}
            {collection.isError && !collection.data && (
              <InfoRetry
                message="Couldn’t load this collection."
                retry={() => void collection.refetch()}
              />
            )}
            {collection.data && (
              <ul className="flex gap-3 overflow-x-auto pb-2">
                {[...collection.data.parts]
                  .sort((a, b) => (a.releaseDate || '9999').localeCompare(b.releaseDate || '9999'))
                  .map((part) => (
                    <li
                      key={part.id}
                      aria-current={part.id === item.id || undefined}
                      className="w-22 shrink-0 sm:w-27"
                    >
                      <div
                        className={`relative mb-2 aspect-2/3 overflow-hidden rounded-lg border bg-muted ${part.id === item.id ? 'border-primary' : ''}`}
                      >
                        {part.posterUrl ? (
                          <Image
                            src={part.posterUrl}
                            alt=""
                            fill
                            sizes="108px"
                            className="object-cover"
                          />
                        ) : (
                          <Film
                            aria-hidden
                            className="absolute inset-0 m-auto size-6 text-muted-foreground"
                          />
                        )}
                      </div>
                      <p className="text-xs leading-snug font-medium">{part.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {part.releaseDate?.slice(0, 4)}
                      </p>
                    </li>
                  ))}
              </ul>
            )}
          </section>
        )}
      </div>

      <VideoPlayerDialog
        item={playback ? item : null}
        episode={playback?.episode}
        onClose={() => setPlayback(null)}
        returnFocusTo={playerTrigger}
      />
    </>
  )
}

function EpisodeSkeletons() {
  return (
    <div aria-hidden className="divide-y overflow-hidden rounded-xl border">
      {['first', 'second', 'third'].map((row) => (
        <div key={row} className="flex items-start gap-2.5 px-3 py-3 sm:gap-4">
          <Skeleton className="mt-1 size-4 shrink-0 motion-reduce:animate-none" />
          <Skeleton className="aspect-video w-18 shrink-0 motion-reduce:animate-none sm:w-32" />
          <div className="flex min-w-0 flex-1 flex-col gap-2 pt-1">
            <Skeleton className="h-3.5 w-2/5 motion-reduce:animate-none" />
            <Skeleton className="h-2.5 w-1/4 motion-reduce:animate-none" />
            <Skeleton className="h-3 w-4/5 motion-reduce:animate-none" />
          </div>
          <Skeleton className="size-8 shrink-0 motion-reduce:animate-none" />
        </div>
      ))}
    </div>
  )
}

function PortraitSkeletons() {
  return (
    <div aria-hidden className="flex gap-3 overflow-hidden">
      {['first', 'second', 'third', 'fourth', 'fifth'].map((portrait) => (
        <div key={portrait} className="flex w-22 shrink-0 flex-col gap-2 sm:w-27">
          <Skeleton className="aspect-2/3 w-full rounded-lg motion-reduce:animate-none" />
          <Skeleton className="h-3 w-4/5 motion-reduce:animate-none" />
        </div>
      ))}
    </div>
  )
}

function InfoRetry({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      <p role="status">{message}</p>
      <Button size="sm" variant="outline" onClick={retry}>
        Retry
      </Button>
    </div>
  )
}
