import { Expose, Type } from "class-transformer";

export class MediaItemResponseDto {
  @Expose()
  declare id: number;

  @Expose()
  declare title: string;

  @Expose()
  declare overview: string;

  @Expose()
  declare mediaType: string;

  @Expose()
  declare adult: boolean;

  @Expose()
  declare originalLanguage: string;

  @Expose()
  declare genreIds: number[];

  @Expose()
  declare popularity: number;

  @Expose()
  declare releaseDate: string | null;

  @Expose()
  declare voteAverage: number;

  @Expose()
  declare voteCount: number;

  @Expose()
  declare posterUrl: string | null;

  @Expose()
  declare backdropUrl: string | null;
}

export class PaginatedMediaItemsResponseDto {
  @Expose()
  declare page: number;

  @Expose()
  declare total_pages: number;

  @Expose()
  declare total_results: number;

  @Expose()
  @Type(() => MediaItemResponseDto)
  declare results: MediaItemResponseDto[];
}
