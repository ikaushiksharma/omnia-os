import { IsOptional, IsString, MinLength } from 'class-validator'

export class SetPasswordDto {
  @IsString()
  @MinLength(8)
  newPassword!: string

  @IsOptional()
  @IsString()
  currentPassword?: string
}
