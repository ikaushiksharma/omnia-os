import { ArrayNotEmpty, IsArray, IsString } from "class-validator";

export class ImportWatchlistDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  declare titles: string[];
}
