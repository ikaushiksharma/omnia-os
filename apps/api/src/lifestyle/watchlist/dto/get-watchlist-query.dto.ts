import { IsEnum, IsIn, IsNumberString, IsOptional, IsString } from "class-validator";
import { MediaType } from "./search-watchlist.dto";

export class GetWatchlistQueryDto {
  @IsOptional()
  @IsNumberString()
  page?: string;

  @IsOptional()
  @IsNumberString()
  limit?: string;

  @IsOptional()
  @IsIn(["createdAt", "voteAverage", "popularity"])
  sortBy?: string;

  @IsOptional()
  @IsIn(["asc", "desc"])
  order?: string;

  /** Comma-separated TMDB genre IDs, e.g. "28,35,18" */
  @IsOptional()
  @IsString()
  genres?: string;

  @IsOptional()
  @IsEnum(MediaType)
  mediaType?: MediaType;
}
