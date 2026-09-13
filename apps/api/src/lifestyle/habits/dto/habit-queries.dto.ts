import { IsIn, IsOptional, IsUUID, Validate } from 'class-validator'
import { IsDayKeyConstraint } from './validators'

/** `today` is the browser's date; the server trusts it within ±1 day of its own view. */
export class DayQueryDto {
  @IsOptional()
  @Validate(IsDayKeyConstraint)
  date?: string

  @IsOptional()
  @Validate(IsDayKeyConstraint)
  today?: string
}

export class LogsQueryDto {
  @Validate(IsDayKeyConstraint)
  from!: string

  @Validate(IsDayKeyConstraint)
  to!: string

  @IsOptional()
  @IsUUID()
  habitId?: string
}

export class RangeQueryDto {
  @IsOptional()
  @Validate(IsDayKeyConstraint)
  from?: string

  @IsOptional()
  @Validate(IsDayKeyConstraint)
  to?: string

  @IsOptional()
  @Validate(IsDayKeyConstraint)
  today?: string
}

export class ListHabitsQueryDto {
  @IsOptional()
  @IsIn(['true', 'false'])
  includeArchived?: 'true' | 'false'
}
