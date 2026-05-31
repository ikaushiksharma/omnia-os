import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested
} from 'class-validator'
import { Type } from 'class-transformer'

export class RecurrenceRuleDto {
  @IsIn(['daily', 'weekly', 'monthly'])
  type: 'daily' | 'weekly' | 'monthly'

  @IsInt()
  interval: number

  @IsArray()
  @IsInt({ each: true })
  @IsOptional()
  daysOfWeek?: number[]

  @IsInt()
  @IsOptional()
  dayOfMonth?: number
}

export class CreateQuickTaskDto {
  @IsString()
  title: string

  @IsDateString()
  @IsOptional()
  dueDate?: string

  @IsBoolean()
  @IsOptional()
  isUrgent?: boolean

  @IsBoolean()
  @IsOptional()
  isImportant?: boolean
}

export class CreateColumnDto {
  @IsString()
  name: string

  @IsString()
  @IsOptional()
  color?: string
}

export class UpdateColumnDto {
  @IsString()
  @IsOptional()
  name?: string

  @IsString()
  @IsOptional()
  color?: string

  @IsBoolean()
  @IsOptional()
  isCompleted?: boolean
}

export class ReorderColumnsDto {
  @IsArray()
  @IsString({ each: true })
  columnIds: string[]
}

export class CreateTaskDto {
  @IsString()
  columnId: string

  @IsString()
  title: string

  @IsString()
  @IsOptional()
  description?: string

  @IsString()
  @IsOptional()
  priority?: string

  @IsDateString()
  @IsOptional()
  dueDate?: string

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  labels?: string[]

  @IsString()
  @IsOptional()
  notes?: string

  @IsBoolean()
  @IsOptional()
  isUrgent?: boolean

  @IsBoolean()
  @IsOptional()
  isImportant?: boolean

  @IsBoolean()
  @IsOptional()
  isRecurring?: boolean

  @ValidateNested()
  @Type(() => RecurrenceRuleDto)
  @IsOptional()
  recurrenceRule?: RecurrenceRuleDto
}

export class UpdateTaskDto {
  @IsString()
  @IsOptional()
  title?: string

  @IsString()
  @IsOptional()
  description?: string

  @IsString()
  @IsOptional()
  priority?: string

  @IsDateString()
  @IsOptional()
  dueDate?: string | null

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  labels?: string[]

  @IsString()
  @IsOptional()
  notes?: string | null

  @IsBoolean()
  @IsOptional()
  isUrgent?: boolean

  @IsBoolean()
  @IsOptional()
  isImportant?: boolean

  // Set to ISO string to commit task to My Day for today; null to remove
  @IsDateString()
  @IsOptional()
  myDayDate?: string | null

  // Set to ISO string when task is completed
  @IsDateString()
  @IsOptional()
  completedAt?: string | null

  @IsBoolean()
  @IsOptional()
  isRecurring?: boolean

  @ValidateNested()
  @Type(() => RecurrenceRuleDto)
  @IsOptional()
  recurrenceRule?: RecurrenceRuleDto | null
}

export class MoveTaskDto {
  @IsString()
  columnId: string

  @IsNumber()
  position: number
}
