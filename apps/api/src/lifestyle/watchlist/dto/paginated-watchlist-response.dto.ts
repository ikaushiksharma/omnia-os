import { Expose, Type } from 'class-transformer'
import { WatchlistItemResponseDto } from './watchlist-item-response.dto'
import { WatchlistOwnerDto } from './watchlist-response.dto'

/** How a list's items split across the watch states. */
export class WatchlistStatusCountsDto {
  @Expose()
  declare wantToWatch: number

  @Expose()
  declare watched: number
}

export class WatchlistListItemResponseDto {
  @Expose()
  declare id: string

  @Expose()
  declare name: string

  @Expose()
  declare userId: string

  @Expose()
  declare createdAt: Date

  @Expose()
  declare updatedAt: Date

  @Expose()
  declare totalItems: number

  @Expose()
  @Type(() => WatchlistStatusCountsDto)
  declare statusCounts: WatchlistStatusCountsDto
}

export class PaginatedWatchlistItemsResponseDto {
  @Expose()
  @Type(() => WatchlistItemResponseDto)
  declare items: WatchlistItemResponseDto[]

  @Expose()
  declare total: number

  @Expose()
  declare page: number

  @Expose()
  declare limit: number

  @Expose()
  declare hasNextPage: boolean
}

export class PaginatedWatchlistDetailResponseDto {
  @Expose()
  declare id: string

  @Expose()
  declare name: string

  @Expose()
  declare userId: string

  @Expose()
  declare createdAt: Date

  @Expose()
  declare updatedAt: Date

  @Expose()
  @Type(() => WatchlistOwnerDto)
  declare user: WatchlistOwnerDto

  @Expose()
  @Type(() => WatchlistItemResponseDto)
  declare items: WatchlistItemResponseDto[]

  @Expose()
  declare total: number

  @Expose()
  declare page: number

  @Expose()
  declare limit: number

  @Expose()
  declare hasNextPage: boolean

  /**
   * Counts every item in the list regardless of the `status` query param, so the
   * status filter can show stable totals on the option the user is not on.
   */
  @Expose()
  @Type(() => WatchlistStatusCountsDto)
  declare statusCounts: WatchlistStatusCountsDto
}

export class SharedWatchlistMetaResponseDto {
  @Expose()
  declare id: string

  @Expose()
  declare name: string

  @Expose()
  declare userId: string

  @Expose()
  declare createdAt: Date

  @Expose()
  declare updatedAt: Date

  @Expose()
  @Type(() => WatchlistOwnerDto)
  declare user: WatchlistOwnerDto

  @Expose()
  declare totalItems: number
}
