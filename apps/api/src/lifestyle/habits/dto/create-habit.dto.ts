import {
  HABIT_CATEGORY_MAX,
  HABIT_COLORS,
  HABIT_DESCRIPTION_MAX,
  HABIT_FREQUENCIES,
  HABIT_NAME_MAX,
  HABIT_TIMES_OF_DAY,
  HABIT_TYPES,
  HABIT_UNIT_MAX,
  type HabitFrequency,
  type HabitTimeOfDay,
  type HabitType
} from '@repo/core'
import { Type } from 'class-transformer'
import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  Max,
  MaxLength,
  Validate,
  ValidateNested
} from 'class-validator'
import { IsDayKeyConstraint, IsFrequencyValuesConstraint, REMINDER_TIME_RE } from './validators'

export class HabitReminderInputDto {
  @Matches(REMINDER_TIME_RE, { message: 'reminderTime must be HH:mm' })
  reminderTime!: string

  @IsBoolean()
  isEnabled!: boolean
}

export class CreateHabitDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(HABIT_NAME_MAX)
  name!: string

  @IsOptional()
  @IsString()
  @MaxLength(HABIT_DESCRIPTION_MAX)
  description?: string | null

  @IsOptional()
  @IsString()
  @MaxLength(16)
  icon?: string | null

  @IsOptional()
  @IsIn([...HABIT_COLORS])
  color?: string | null

  @IsIn([...HABIT_TYPES])
  type!: HabitType

  @IsOptional()
  @IsNumber()
  @IsPositive()
  @Max(1_000_000)
  targetValue?: number | null

  @IsOptional()
  @IsString()
  @MaxLength(HABIT_UNIT_MAX)
  unit?: string | null

  @IsOptional()
  @IsNumber()
  @IsPositive()
  @Max(1_000_000)
  stepValue?: number | null

  @IsIn([...HABIT_FREQUENCIES])
  frequencyType!: HabitFrequency

  @IsOptional()
  @Validate(IsFrequencyValuesConstraint)
  frequencyValues?: number[] | number | null

  @IsOptional()
  @IsIn([...HABIT_TIMES_OF_DAY])
  timeOfDay?: HabitTimeOfDay

  @IsOptional()
  @Validate(IsDayKeyConstraint)
  startDate?: string

  @IsOptional()
  @IsString()
  @MaxLength(40)
  presetKey?: string | null

  @IsOptional()
  @IsString()
  @MaxLength(HABIT_CATEGORY_MAX)
  category?: string | null

  /** `null` removes the habit's reminder. */
  @IsOptional()
  @ValidateNested()
  @Type(() => HabitReminderInputDto)
  reminder?: HabitReminderInputDto | null
}
