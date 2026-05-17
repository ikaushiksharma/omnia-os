import { MediaType } from "./search-watchlist.dto";
export declare class WatchlistItemResponseDto {
    id: number;
    tmdbId: number;
    mediaType: MediaType;
    title: string;
    overview: string;
    posterUrl: string | null;
    backdropUrl: string | null;
    voteAverage: number;
    voteCount: number;
    popularity: number;
    releaseDate: string | null;
    originalLanguage: string;
    adult: boolean;
    genreIds: number[];
    createdAt: Date;
}
//# sourceMappingURL=watchlist-item-response.dto.d.ts.map