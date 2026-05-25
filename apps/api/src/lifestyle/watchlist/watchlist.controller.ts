import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from "@nestjs/common";
import { Session, type UserSession } from "@thallesp/nestjs-better-auth";
import { plainToInstance } from "class-transformer";
import { AddToWatchlistDto } from "./dto/add-to-watchlist.dto";
import { GetWatchlistQueryDto } from "./dto/get-watchlist-query.dto";
import { ImportWatchlistDto } from "./dto/import-watchlist.dto";
import { InvitationResponseDto } from "./dto/invitation-response.dto";
import {
  MediaItemResponseDto,
  PaginatedMediaItemsResponseDto,
} from "./dto/media-item-response.dto";
import {
  PaginatedWatchlistDetailResponseDto,
  PaginatedWatchlistItemsResponseDto,
  SharedWatchlistMetaResponseDto,
} from "./dto/paginated-watchlist-response.dto";
import { SearchWatchlistDto } from "./dto/search-watchlist.dto";
import { ShareWatchlistDto } from "./dto/share-watchlist.dto";
import { WatchlistItemResponseDto } from "./dto/watchlist-item-response.dto";
import { WatchlistService } from "./watchlist.service";

@Controller("lifestyle/watchlist")
export class WatchlistController {
  constructor(private readonly watchlistService: WatchlistService) {}

  @Get()
  async getWatchlist(
    @Session() session: UserSession,
    @Query() query: GetWatchlistQueryDto,
  ): Promise<PaginatedWatchlistItemsResponseDto> {
    const result = await this.watchlistService.getWatchlist(session.user.id, query);
    return plainToInstance(PaginatedWatchlistItemsResponseDto, result, {
      excludeExtraneousValues: true,
    });
  }

  @Post()
  async addToWatchlist(
    @Session() session: UserSession,
    @Body() dto: AddToWatchlistDto,
  ): Promise<WatchlistItemResponseDto> {
    const item = await this.watchlistService.addToWatchlist(session.user.id, dto);
    return plainToInstance(WatchlistItemResponseDto, item, { excludeExtraneousValues: true });
  }

  @Post("import")
  async importWatchlist(@Session() session: UserSession, @Body() dto: ImportWatchlistDto) {
    return this.watchlistService.importWatchlist(session.user.id, dto.titles);
  }

  @Delete(":tmdbId/:mediaType")
  @HttpCode(HttpStatus.NO_CONTENT)
  removeFromWatchlist(
    @Session() session: UserSession,
    @Param("tmdbId", ParseIntPipe) tmdbId: number,
    @Param("mediaType") mediaType: string,
  ): Promise<void> {
    return this.watchlistService.removeFromWatchlist(session.user.id, tmdbId, mediaType);
  }

  @Get("trending")
  async getTrending(): Promise<MediaItemResponseDto[]> {
    const items = await this.watchlistService.getTrending();
    return plainToInstance(MediaItemResponseDto, items, { excludeExtraneousValues: true });
  }

  @Get("search")
  async search(@Query() query: SearchWatchlistDto): Promise<PaginatedMediaItemsResponseDto> {
    const result = await this.watchlistService.search(query);
    return plainToInstance(PaginatedMediaItemsResponseDto, result, {
      excludeExtraneousValues: true,
    });
  }

  // Must come before :id to avoid route conflicts
  @Get("mine")
  async getMyWatchlistInfo(@Session() session: UserSession): Promise<{ id: string; name: string }> {
    return this.watchlistService.getMyWatchlistInfo(session.user.id);
  }

  @Get("keys")
  async getWatchlistKeys(
    @Session() session: UserSession,
  ): Promise<{ tmdbId: number; mediaType: string }[]> {
    return this.watchlistService.getWatchlistKeys(session.user.id);
  }

  @Get("shared")
  async getSharedWatchlists(
    @Session() session: UserSession,
  ): Promise<SharedWatchlistMetaResponseDto[]> {
    const watchlists = await this.watchlistService.getSharedWatchlists(session.user.id);
    return plainToInstance(SharedWatchlistMetaResponseDto, watchlists, {
      excludeExtraneousValues: true,
    });
  }

  @Get(":id")
  async getWatchlistById(
    @Session() session: UserSession,
    @Param("id") id: string,
    @Query() query: GetWatchlistQueryDto,
  ): Promise<PaginatedWatchlistDetailResponseDto> {
    const watchlist = await this.watchlistService.getWatchlistById(id, session.user.id, query);
    return plainToInstance(PaginatedWatchlistDetailResponseDto, watchlist, {
      excludeExtraneousValues: true,
    });
  }

  @Post(":id/share")
  @HttpCode(HttpStatus.CREATED)
  async shareWatchlist(
    @Session() session: UserSession,
    @Param("id") id: string,
    @Body() dto: ShareWatchlistDto,
  ): Promise<InvitationResponseDto> {
    const invitation = await this.watchlistService.shareWatchlist(id, session.user.id, dto);
    return plainToInstance(InvitationResponseDto, invitation, { excludeExtraneousValues: true });
  }
}
