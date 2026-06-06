import { IsString, IsNotEmpty, IsOptional, IsNumber } from 'class-validator'

export class CreateHabitDto {
  @IsString()
  @IsNotEmpty()
  name: string

  @IsString()
  @IsNotEmpty()
  type: string // 'boolean' | 'numeric'

  @IsNumber()
  @IsOptional()
  targetValue?: number

  @IsString()
  @IsNotEmpty()
  frequencyType: string

  @IsNotEmpty()
  frequencyValues: any // e.g. [1, 2] or 3

  @IsString()
  @IsNotEmpty()
  timeOfDay: string
}
