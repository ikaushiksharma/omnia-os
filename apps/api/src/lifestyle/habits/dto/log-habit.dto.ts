import { IsString, IsNotEmpty, IsOptional, IsNumber } from 'class-validator'

export class LogHabitDto {
  @IsString()
  @IsNotEmpty()
  date: string // YYYY-MM-DD

  @IsString()
  @IsNotEmpty()
  status: string // 'completed' | 'skipped' | 'failed'

  @IsNumber()
  @IsOptional()
  value?: number

  @IsString()
  @IsOptional()
  note?: string
}
