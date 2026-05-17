import { ConfigService } from "@nestjs/config";
import type { TrendingItem, PaginatedMediaItems } from "./interfaces/watchlist.interface";
import type { SearchWatchlistDto } from "./dto/search-watchlist.dto";
import type { AddToWatchlistDto } from "./dto/add-to-watchlist.dto";
import { PrismaService } from "../../prisma/prisma.service";
import type { WatchlistItem } from "../../../prisma/lib/prisma";
export declare class WatchlistService {
    private readonly configService;
    private readonly prisma;
    private readonly tmdbBaseUrl;
    private readonly tmdbImageBase;
    private readonly logger;
    constructor(configService: ConfigService, prisma: PrismaService);
    getTrending(): Promise<TrendingItem[]>;
    search(dto: SearchWatchlistDto): Promise<PaginatedMediaItems>;
    getWatchlist(): Promise<WatchlistItem[]>;
    addToWatchlist(dto: AddToWatchlistDto): Promise<WatchlistItem>;
    removeFromWatchlist(tmdbId: number, mediaType: string): Promise<void>;
    private buildHeaders;
    private buildImageUrl;
    private mapMediaItem;
    private handleTmdbError;
}
//# sourceMappingURL=watchlist.service.d.ts.map