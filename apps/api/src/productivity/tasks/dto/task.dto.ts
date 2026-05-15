import { IsArray, IsDateString, IsNumber, IsOptional, IsString } from "class-validator";

export class CreateColumnDto {
  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  color?: string;
}

export class UpdateColumnDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  color?: string;
}

export class ReorderColumnsDto {
  @IsArray()
  @IsString({ each: true })
  columnIds: string[];
}

export class CreateTaskDto {
  @IsString()
  columnId: string;

  @IsString()
  title: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  priority?: string;

  @IsDateString()
  @IsOptional()
  dueDate?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  labels?: string[];

  @IsString()
  @IsOptional()
  notes?: string;
}

export class UpdateTaskDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  priority?: string;

  @IsDateString()
  @IsOptional()
  dueDate?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  labels?: string[];

  @IsString()
  @IsOptional()
  notes?: string;
}

export class MoveTaskDto {
  @IsString()
  columnId: string;

  @IsNumber()
  position: number;
}
