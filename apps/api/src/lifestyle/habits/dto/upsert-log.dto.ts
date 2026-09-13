import { HABIT_LOG_NOTE_MAX, USER_LOG_STATUSES, type UserLogStatus } from '@repo/core'
import { IsIn, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator'

/**
 * - `status` alone: mark completed / skipped / missed (numeric "completed" fills the target).
 * - `value` alone (numeric): the status is derived — `partial` below target, `completed` at it,
 *   and 0 deletes the log.
 * - `note` alone: edits the note of an existing log.
 */
export class UpsertLogDto {
  @IsOptional()
  @IsIn([...USER_LOG_STATUSES])
  status?: UserLogStatus

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1_000_000)
  value?: number | null

  @IsOptional()
  @IsString()
  @MaxLength(HABIT_LOG_NOTE_MAX)
  note?: string | null
}
