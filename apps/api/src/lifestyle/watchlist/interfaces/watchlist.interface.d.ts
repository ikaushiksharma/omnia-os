export interface TmdbMediaItem {
    id: number;
    title?: string;
    name?: string;
    original_title?: string;
    original_name?: string;
    overview: string;
    media_type: string;
    adult: boolean;
    original_language: string;
    genre_ids: number[];
    popularity: number;
    release_date?: string;
    first_air_date?: string;
    vote_average: number;
    vote_count: number;
    video?: boolean;
    poster_path: string | null;
    backdrop_path: string | null;
}
export type TmdbTrendingItem = TmdbMediaItem;
export interface MediaItem {
    id: number;
    title: string;
    overview: string;
    mediaType: string;
    adult: boolean;
    originalLanguage: string;
    genreIds: number[];
    popularity: number;
    releaseDate: string | null;
    voteAverage: number;
    voteCount: number;
    posterUrl: string | null;
    backdropUrl: string | null;
}
export type TrendingItem = MediaItem;
export type SearchResultItem = MediaItem;
export interface TmdbPaginatedResponse {
    page: number;
    total_pages: number;
    total_results: number;
    results: TmdbMediaItem[];
}
export interface PaginatedMediaItems {
    page: number;
    total_pages: number;
    total_results: number;
    results: MediaItem[];
}
//# sourceMappingURL=watchlist.interface.d.ts.map