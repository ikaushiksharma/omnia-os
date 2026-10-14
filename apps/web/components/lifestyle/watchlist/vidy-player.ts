/** Vidy accepts TMDB IDs for both movies and TV, including anime catalogued by TMDB. */
export function getVidyEmbedUrl(id: number, mediaType: string): string | null {
  if (!Number.isSafeInteger(id) || id <= 0 || (mediaType !== 'movie' && mediaType !== 'tv')) {
    return null
  }

  const url = new URL(mediaType === 'movie' ? `/movie/${id}` : `/tv/${id}/1/1`, 'https://vidy.st')
  url.searchParams.set('autoplay', 'true')

  if (mediaType === 'tv') {
    url.searchParams.set('nextEpisode', 'true')
    url.searchParams.set('episodeSelector', 'true')
    url.searchParams.set('autoplayNextEpisode', 'true')
  }

  return url.toString()
}
