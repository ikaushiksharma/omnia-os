import { IsEmail } from "class-validator";

export class ShareWatchlistDto {
  @IsEmail()
  declare email: string;
}
