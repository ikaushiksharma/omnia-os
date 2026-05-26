import { Expose, Type } from "class-transformer";
import { WatchlistItemResponseDto } from "./watchlist-item-response.dto";
import { WatchlistOwnerDto } from "./watchlist-response.dto";

export class WatchlistListItemResponseDto {
  @Expose()
  declare id: string;

  @Expose()
  declare name: string;

  @Expose()
  declare userId: string;

  @Expose()
  declare createdAt: Date;

  @Expose()
  declare updatedAt: Date;

  @Expose()
  declare totalItems: number;
}

export class PaginatedWatchlistItemsResponseDto {
  @Expose()
  @Type(() => WatchlistItemResponseDto)
  declare items: WatchlistItemResponseDto[];

  @Expose()
  declare total: number;

  @Expose()
  declare page: number;

  @Expose()
  declare limit: number;

  @Expose()
  declare hasNextPage: boolean;
}

export class PaginatedWatchlistDetailResponseDto {
  @Expose()
  declare id: string;

  @Expose()
  declare name: string;

  @Expose()
  declare userId: string;

  @Expose()
  declare createdAt: Date;

  @Expose()
  declare updatedAt: Date;

  @Expose()
  @Type(() => WatchlistOwnerDto)
  declare user: WatchlistOwnerDto;

  @Expose()
  @Type(() => WatchlistItemResponseDto)
  declare items: WatchlistItemResponseDto[];

  @Expose()
  declare total: number;

  @Expose()
  declare page: number;

  @Expose()
  declare limit: number;

  @Expose()
  declare hasNextPage: boolean;
}

export class SharedWatchlistMetaResponseDto {
  @Expose()
  declare id: string;

  @Expose()
  declare name: string;

  @Expose()
  declare userId: string;

  @Expose()
  declare createdAt: Date;

  @Expose()
  declare updatedAt: Date;

  @Expose()
  @Type(() => WatchlistOwnerDto)
  declare user: WatchlistOwnerDto;

  @Expose()
  declare totalItems: number;
}
