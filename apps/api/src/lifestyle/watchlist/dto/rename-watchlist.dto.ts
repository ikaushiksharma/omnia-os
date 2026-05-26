import { IsNotEmpty, IsString, MaxLength } from "class-validator";

export class RenameWatchlistDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  declare name: string;
}
