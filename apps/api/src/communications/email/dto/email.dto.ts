import { IsString, IsEmail, IsOptional, IsBoolean } from "class-validator";

export class SendEmailDto {
  @IsEmail()
  to!: string;

  @IsString()
  subject!: string;

  @IsString()
  body!: string;

  @IsOptional()
  @IsString()
  threadId?: string;

  @IsOptional()
  @IsString()
  inReplyTo?: string;
}

export class MarkReadDto {
  @IsBoolean()
  isRead!: boolean;
}

export class ToggleStarDto {
  @IsBoolean()
  starred!: boolean;
}
