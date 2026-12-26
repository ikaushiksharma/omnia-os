import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  ValidateNested
} from 'class-validator'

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

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const PRIORITIES = ['urgent', 'high', 'medium', 'low']

export class SubtaskDto {
  @IsString()
  id: string

  @IsString()
  title: string

  @IsBoolean()
  done: boolean
}

export class CreateQuickTaskDto {
  @IsString()
  title: string

  @IsIn(PRIORITIES)
  @IsOptional()
  priority?: string

  @Matches(TIME)
  @IsOptional()
  dueTime?: string

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  labels?: string[]

  @IsDateString()
  @IsOptional()
  dueDate?: string

  /** Set to plan the task for My Day. */
  @IsDateString()
  @IsOptional()
  myDayDate?: string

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
  /** Moves the task to the first open column of another project. */
  @IsString()
  @IsOptional()
  projectId?: string

  @Matches(TIME)
  @IsOptional()
  dueTime?: string | null

  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => SubtaskDto)
  @IsOptional()
  subtasks?: SubtaskDto[]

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

export class OrderMyDayDto {
  @IsArray()
  @ArrayMaxSize(500)
  @IsString({ each: true })
  taskIds: string[]
}
