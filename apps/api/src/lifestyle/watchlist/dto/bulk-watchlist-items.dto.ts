import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  ValidateNested
} from 'class-validator'
import { MediaType } from './search-watchlist.dto'
import { WatchItemStatus } from './update-watchlist-item-status.dto'

/** Identifies a title. Status and membership are keyed on the title, not on a row id. */
export class WatchlistItemRefDto {
  @IsInt()
  declare tmdbId: number

  @IsEnum(MediaType)
  declare mediaType: MediaType
}

const MAX_BULK_ITEMS = 200

export class BulkUpdateStatusDto {
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(MAX_BULK_ITEMS)
  @ValidateNested({ each: true })
  @Type(() => WatchlistItemRefDto)
  declare items: WatchlistItemRefDto[]

  @IsEnum(WatchItemStatus)
  declare status: WatchItemStatus
}

export class BulkRemoveDto {
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(MAX_BULK_ITEMS)
  @ValidateNested({ each: true })
  @Type(() => WatchlistItemRefDto)
  declare items: WatchlistItemRefDto[]

  /** Restricts the delete to one list. Omit to drop the titles from every list. */
  @IsOptional()
  @IsString()
  watchlistId?: string
}
