import { Expose } from 'class-transformer'
import { MediaType } from './search-watchlist.dto'

export class WatchlistItemResponseDto {
  @Expose()
  declare id: number

  @Expose()
  declare watchlistId: string

  @Expose()
  declare tmdbId: number

  @Expose()
  declare mediaType: MediaType

  @Expose()
  declare title: string

  @Expose()
  declare overview: string

  @Expose()
  declare posterUrl: string | null

  @Expose()
  declare backdropUrl: string | null

  @Expose()
  declare voteAverage: number

  @Expose()
  declare voteCount: number

  @Expose()
  declare popularity: number

  @Expose()
  declare releaseDate: string | null

  @Expose()
  declare originalLanguage: string

  @Expose()
  declare adult: boolean

  @Expose()
  declare genreIds: number[]

  @Expose()
  declare createdAt: Date

  @Expose()
  declare status: string
}
