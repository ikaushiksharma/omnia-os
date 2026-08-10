import { IsEnum } from 'class-validator'

export enum WatchItemStatus {
  WANT_TO_WATCH = 'WANT_TO_WATCH',
  WATCHED = 'WATCHED'
}

export class UpdateWatchlistItemStatusDto {
  @IsEnum(WatchItemStatus)
  declare status: WatchItemStatus
}
