import { IsEnum, IsIn, IsNumberString, IsOptional, IsString } from 'class-validator'
import { MediaType } from './search-watchlist.dto'
import { WatchItemStatus } from './update-watchlist-item-status.dto'

export class GetWatchlistQueryDto {
  @IsOptional()
  @IsNumberString()
  page?: string

  @IsOptional()
  @IsNumberString()
  limit?: string

  @IsOptional()
  @IsIn(['createdAt', 'voteAverage', 'popularity'])
  sortBy?: string

  @IsOptional()
  @IsIn(['asc', 'desc'])
  order?: string

  /** Comma-separated TMDB genre IDs, e.g. "28,35,18" */
  @IsOptional()
  @IsString()
  genres?: string

  @IsOptional()
  @IsEnum(MediaType)
  mediaType?: MediaType

  /** Narrows the page to one watch state. Status counts are unaffected by it. */
  @IsOptional()
  @IsEnum(WatchItemStatus)
  status?: WatchItemStatus
}
