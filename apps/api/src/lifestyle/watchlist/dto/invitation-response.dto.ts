import { Expose, Type } from "class-transformer";

export class InvitationSenderDto {
  @Expose()
  declare id: string;

  @Expose()
  declare name: string;

  @Expose()
  declare email: string;

  @Expose()
  declare image: string | null;
}

export class InvitationWatchlistDto {
  @Expose()
  declare id: string;

  @Expose()
  declare name: string;
}

export class InvitationResponseDto {
  @Expose()
  declare id: string;

  @Expose()
  declare watchlistId: string;

  @Expose()
  declare senderId: string;

  @Expose()
  declare receiverId: string;

  @Expose()
  declare status: string;

  @Expose()
  declare createdAt: Date;

  @Expose()
  declare updatedAt: Date;

  @Expose()
  @Type(() => InvitationSenderDto)
  declare sender: InvitationSenderDto;

  @Expose()
  @Type(() => InvitationWatchlistDto)
  declare watchlist: InvitationWatchlistDto;
}
