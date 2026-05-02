import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Min } from "class-validator";
import { Type } from "class-transformer";

export enum MediaType {
  MOVIE = "movie",
  TV = "tv",
}

export class SearchWatchlistDto {
  @IsString()
  @IsNotEmpty()
  declare query: string;

  @IsOptional()
  @IsEnum(MediaType)
  media_type?: MediaType;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;
}
