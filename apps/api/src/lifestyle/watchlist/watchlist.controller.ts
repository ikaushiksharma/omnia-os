import { Controller, Get, Query } from "@nestjs/common";
import { WatchlistService } from "./watchlist.service";
import type { TrendingItem, PaginatedMediaItems } from "./interfaces/watchlist.interface";
import { SearchWatchlistDto } from "./dto/search-watchlist.dto";

@Controller("lifestyle/watchlist")
export class WatchlistController {
  constructor(private readonly watchlistService: WatchlistService) {}

  @Get("trending")
  getTrending(): Promise<TrendingItem[]> {
    return this.watchlistService.getTrending();
  }

  @Get("search")
  search(@Query() query: SearchWatchlistDto): Promise<PaginatedMediaItems> {
    return this.watchlistService.search(query);
  }
}
