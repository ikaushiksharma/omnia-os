import { WatchlistService } from "./watchlist.service";
import { SearchWatchlistDto } from "./dto/search-watchlist.dto";
import { AddToWatchlistDto } from "./dto/add-to-watchlist.dto";
import { WatchlistItemResponseDto } from "./dto/watchlist-item-response.dto";
import { MediaItemResponseDto, PaginatedMediaItemsResponseDto } from "./dto/media-item-response.dto";
export declare class WatchlistController {
    private readonly watchlistService;
    constructor(watchlistService: WatchlistService);
    getWatchlist(): Promise<WatchlistItemResponseDto[]>;
    addToWatchlist(dto: AddToWatchlistDto): Promise<WatchlistItemResponseDto>;
    removeFromWatchlist(tmdbId: number, mediaType: string): Promise<void>;
    getTrending(): Promise<MediaItemResponseDto[]>;
    search(query: SearchWatchlistDto): Promise<PaginatedMediaItemsResponseDto>;
}
//# sourceMappingURL=watchlist.controller.d.ts.map