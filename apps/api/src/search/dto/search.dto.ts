import { IsIn, IsOptional, IsString } from 'class-validator'

export type SearchCategory = 'all' | 'tasks' | 'emails' | 'notes' | 'lifestyle'

export class AskSearchQueryDto {
  @IsString()
  query: string

  @IsOptional()
  @IsIn(['all', 'tasks', 'emails', 'notes', 'lifestyle'])
  category?: SearchCategory
}

export interface SearchReference {
  id: string
  type: 'task' | 'email' | 'note' | 'movie' | 'habit'
  title: string
  subtitle?: string
  meta?: Record<string, unknown>
}

export interface SearchResponse {
  answer: string
  references: SearchReference[]
}
