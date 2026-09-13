import { ArrayMaxSize, IsArray, IsOptional, IsString, MaxLength } from 'class-validator'

export class CreateFolderDto {
  @IsString()
  @MaxLength(80)
  name!: string

  @IsOptional()
  @IsString()
  parentId?: string | null
}

export class UpdateFolderDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string

  @IsOptional()
  @IsString()
  parentId?: string | null

  @IsOptional()
  @IsString()
  @MaxLength(20)
  color?: string | null
}

export class ReorderFoldersDto {
  @IsArray()
  @ArrayMaxSize(500)
  @IsString({ each: true })
  ids!: string[]
}
