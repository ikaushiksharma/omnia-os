import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  Min
} from 'class-validator'

export class LogFocusDto {
  /** Made by the browser, so saving the same session twice changes nothing. */
  @IsUUID()
  id: string

  @IsDateString()
  startedAt: string

  @IsDateString()
  endedAt: string

  /** Time the timer ran, without pauses. */
  @IsInt()
  @Min(1)
  @Max(4 * 60 * 60)
  durationSeconds: number

  /** False when it was stopped early. */
  @IsBoolean()
  completed: boolean

  @IsString()
  @IsOptional()
  taskId?: string

  @IsString()
  @IsOptional()
  habitId?: string

  /** The browser's date, which is the day a habit is logged on. */
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  today: string
}
