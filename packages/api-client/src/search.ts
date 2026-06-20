import { apiFetch } from './client'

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

export type SearchCategory = 'all' | 'tasks' | 'emails' | 'notes' | 'lifestyle'

export const searchApi = {
  ask: (query: string, category?: SearchCategory) =>
    apiFetch<SearchResponse>('/search/ask', {
      method: 'POST',
      body: JSON.stringify({ query, category })
    })
}
