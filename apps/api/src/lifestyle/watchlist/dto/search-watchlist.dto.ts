import { IsEnum, IsNotEmpty, IsNumberString, IsOptional, IsString } from "class-validator";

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
  @IsNumberString()
  page: string = "1";
}
