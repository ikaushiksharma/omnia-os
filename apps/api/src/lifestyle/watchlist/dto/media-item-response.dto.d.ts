export declare class MediaItemResponseDto {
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
export declare class PaginatedMediaItemsResponseDto {
    page: number;
    total_pages: number;
    total_results: number;
    results: MediaItemResponseDto[];
}
//# sourceMappingURL=media-item-response.dto.d.ts.map