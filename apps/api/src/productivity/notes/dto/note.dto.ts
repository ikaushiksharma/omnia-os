import {
  NOTE_LIST_STATUSES,
  NOTE_SORT_FIELDS,
  NOTE_TAG_MAX,
  NOTE_TAGS_MAX,
  NOTE_TITLE_MAX,
  type NoteListStatus,
  type NoteSortField
} from '@repo/core'
import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  Validate,
  ValidateNested
} from 'class-validator'
import { IsDayKeyConstraint } from '../../../lifestyle/habits/dto/validators'

export class CreateNoteDto {
  @IsOptional()
  @IsString()
  @MaxLength(NOTE_TITLE_MAX)
  title?: string

  /** A ProseMirror doc; the shape is checked by the service. */
  @IsOptional()
  @IsObject()
  content?: Record<string, unknown>

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(NOTE_TAGS_MAX)
  @IsString({ each: true })
  @MaxLength(NOTE_TAG_MAX * 2, { each: true })
  tags?: string[]

  @IsOptional()
  @IsString()
  folderId?: string | null

  @IsOptional()
  @IsString()
  @MaxLength(40)
  templateKey?: string
}

/**
 * `version` is required whenever title, content or tags change: the write only applies if the
 * note is still at that version (otherwise 409). Pin/folder changes don't need or bump it, so
 * reorganising from the list never conflicts with an open editor.
 */
export class UpdateNoteDto {
  @IsOptional()
  @IsString()
  @MaxLength(NOTE_TITLE_MAX)
  title?: string

  @IsOptional()
  @IsObject()
  content?: Record<string, unknown>

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(NOTE_TAGS_MAX)
  @IsString({ each: true })
  @MaxLength(NOTE_TAG_MAX * 2, { each: true })
  tags?: string[]

  @IsOptional()
  @IsInt()
  @Min(1)
  version?: number

  @IsOptional()
  @IsBoolean()
  isPinned?: boolean

  @IsOptional()
  @IsString()
  folderId?: string | null
}

export class ListNotesQueryDto {
  @IsOptional()
  @IsIn([...NOTE_LIST_STATUSES])
  status?: NoteListStatus

  /** A folder id, or `none` for notes outside any folder. */
  @IsOptional()
  @IsString()
  folderId?: string

  @IsOptional()
  @IsString()
  @MaxLength(NOTE_TAG_MAX)
  tag?: string

  @IsOptional()
  @IsIn(['true'])
  pinned?: 'true'

  @IsOptional()
  @IsIn(['true'])
  daily?: 'true'

  @IsOptional()
  @IsIn([...NOTE_SORT_FIELDS])
  sort?: NoteSortField

  @IsOptional()
  @IsIn(['asc', 'desc'])
  order?: 'asc' | 'desc'

  @IsOptional()
  @IsString()
  @MaxLength(400)
  cursor?: string

  @IsOptional()
  @Matches(/^\d{1,3}$/)
  limit?: string
}

export class SearchNotesQueryDto {
  @IsString()
  @MaxLength(200)
  q!: string

  @IsOptional()
  @Matches(/^\d{1,2}$/)
  limit?: string
}

export class DailyNoteQueryDto {
  @IsOptional()
  @Validate(IsDayKeyConstraint)
  date?: string

  @IsOptional()
  @Validate(IsDayKeyConstraint)
  today?: string
}

export class RenameTagDto {
  @IsString()
  @MaxLength(NOTE_TAG_MAX)
  from!: string

  /** Empty removes the tag from every note. */
  @IsString()
  @MaxLength(NOTE_TAG_MAX)
  to!: string
}

class ImportNoteItem {
  @IsString()
  @MaxLength(NOTE_TITLE_MAX)
  title!: string

  @IsObject()
  content!: Record<string, unknown>

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[]
}

export class ImportNotesDto {
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => ImportNoteItem)
  notes!: ImportNoteItem[]
}

export class BulkNotesDto {
  @IsArray()
  @ArrayMaxSize(500)
  @IsInt({ each: true })
  ids!: number[]

  @IsIn(['trash', 'restore', 'archive', 'unarchive', 'move', 'purge'])
  action!: 'trash' | 'restore' | 'archive' | 'unarchive' | 'move' | 'purge'

  @IsOptional()
  @IsString()
  folderId?: string | null
}
