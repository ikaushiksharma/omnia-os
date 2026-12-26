import { IsOptional, Validate } from 'class-validator'
import { HabitIdsDto } from './habit-ids.dto'
import { IsDayKeyConstraint } from './validators'

export class PauseHabitsDto extends HabitIdsDto {
  @Validate(IsDayKeyConstraint)
  from!: string

  /** Last day of the break. Left out: until the user resumes. */
  @IsOptional()
  @Validate(IsDayKeyConstraint)
  to?: string
}
