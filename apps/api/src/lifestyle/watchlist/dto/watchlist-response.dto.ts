import { Expose, Type } from "class-transformer";
import { WatchlistItemResponseDto } from "./watchlist-item-response.dto";

export class WatchlistOwnerDto {
  @Expose()
  declare id: string;

  @Expose()
  declare name: string;

  @Expose()
  declare email: string;

  @Expose()
  declare image: string | null;
}

export class WatchlistResponseDto {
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
}
