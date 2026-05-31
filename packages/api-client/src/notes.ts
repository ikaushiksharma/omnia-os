import { apiFetch } from './client'

export interface Note {
  id: number
  title: string
  content: Record<string, unknown>
  tags: string[]
  createdAt: string
  updatedAt: string
}

export interface CreateNoteInput {
  title: string
  content: Record<string, unknown>
  tags?: string[]
}

export interface UpdateNoteInput {
  title?: string
  content?: Record<string, unknown>
  tags?: string[]
}

export const notesApi = {
  getAll: () => apiFetch<Note[]>('/productivity/notes'),
  getOne: (id: number) => apiFetch<Note>(`/productivity/notes/${id}`),
  create: (dto: CreateNoteInput) =>
    apiFetch<Note>('/productivity/notes', {
      method: 'POST',
      body: JSON.stringify(dto)
    }),
  update: (id: number, dto: UpdateNoteInput) =>
    apiFetch<Note>(`/productivity/notes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(dto)
    }),
  remove: (id: number) => apiFetch<Note>(`/productivity/notes/${id}`, { method: 'DELETE' })
}
