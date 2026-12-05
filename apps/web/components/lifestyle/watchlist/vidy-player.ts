export interface EpisodeTarget {
  season: number
  number: number
}

/** Vidy accepts TMDB IDs for both movies and TV, including anime catalogued by TMDB. */
export function getVidyEmbedUrl(
  id: number,
  mediaType: string,
  episode: EpisodeTarget = { season: 1, number: 1 }
): string | null {
  if (!Number.isSafeInteger(id) || id <= 0 || (mediaType !== 'movie' && mediaType !== 'tv')) {
    return null
  }

  if (
    mediaType === 'tv' &&
    (!Number.isSafeInteger(episode.season) ||
      episode.season < 0 ||
      !Number.isSafeInteger(episode.number) ||
      episode.number <= 0)
  ) {
    return null
  }

  const url = new URL(
    mediaType === 'movie' ? `/movie/${id}` : `/tv/${id}/${episode.season}/${episode.number}`,
    'https://vidy.st'
  )
  url.searchParams.set('autoplay', 'true')

  if (mediaType === 'tv') {
    url.searchParams.set('nextEpisode', 'true')
    url.searchParams.set('episodeSelector', 'true')
    url.searchParams.set('autoplayNextEpisode', 'true')
  }

  return url.toString()
}
