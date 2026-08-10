import { IsArray, IsString } from 'class-validator'
import { AddToWatchlistDto } from './add-to-watchlist.dto'

/**
 * Replaces the set of lists holding one title in a single call, so the picker
 * can both add and remove memberships from one submit. An empty array drops the
 * title from every list. The media fields are needed because a checked list the
 * title is not in yet has to be created from scratch.
 */
export class SetItemListsDto extends AddToWatchlistDto {
  @IsArray()
  @IsString({ each: true })
  declare watchlistIds: string[]
}
