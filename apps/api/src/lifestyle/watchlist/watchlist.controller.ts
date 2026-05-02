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
import { plainToInstance } from "class-transformer";
import { WatchlistService } from "./watchlist.service";
import { SearchWatchlistDto } from "./dto/search-watchlist.dto";
import { AddToWatchlistDto } from "./dto/add-to-watchlist.dto";
import { WatchlistItemResponseDto } from "./dto/watchlist-item-response.dto";
import {
  MediaItemResponseDto,
  PaginatedMediaItemsResponseDto,
} from "./dto/media-item-response.dto";

@Controller("lifestyle/watchlist")
export class WatchlistController {
  constructor(private readonly watchlistService: WatchlistService) {}

  @Get()
  async getWatchlist(): Promise<WatchlistItemResponseDto[]> {
    const items = await this.watchlistService.getWatchlist();
    return plainToInstance(WatchlistItemResponseDto, items, { excludeExtraneousValues: true });
  }

  @Post()
  async addToWatchlist(@Body() dto: AddToWatchlistDto): Promise<WatchlistItemResponseDto> {
    const item = await this.watchlistService.addToWatchlist(dto);
    return plainToInstance(WatchlistItemResponseDto, item, { excludeExtraneousValues: true });
  }

  @Delete(":tmdbId/:mediaType")
  @HttpCode(HttpStatus.NO_CONTENT)
  removeFromWatchlist(
    @Param("tmdbId", ParseIntPipe) tmdbId: number,
    @Param("mediaType") mediaType: string,
  ): Promise<void> {
    return this.watchlistService.removeFromWatchlist(tmdbId, mediaType);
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
}
