import { IsArray, IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator'

export class CreateNoteDto {
  @IsString()
  @IsNotEmpty()
  declare title: string

  /** Rich-text / block content stored as JSON (e.g. TipTap / BlockNote document) */
  @IsObject()
  @IsNotEmpty()
  // biome-ignore lint/suspicious/noExplicitAny: note data would be ant type
  declare content: Record<string, any>

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[]
}
