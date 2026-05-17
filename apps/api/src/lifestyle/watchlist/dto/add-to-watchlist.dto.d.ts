import { MediaType } from "./search-watchlist.dto";
export declare class AddToWatchlistDto {
    tmdbId: number;
    mediaType: MediaType;
    title: string;
    overview: string;
    posterUrl?: string | null;
    backdropUrl?: string | null;
    voteAverage: number;
    voteCount: number;
    popularity: number;
    releaseDate?: string | null;
    originalLanguage: string;
    adult: boolean;
    genreIds: number[];
}
//# sourceMappingURL=add-to-watchlist.dto.d.ts.map