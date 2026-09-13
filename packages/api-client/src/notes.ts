import type { DayKey, DocNode, NoteListStatus, NoteSortField } from '@repo/core'
import { ApiError, apiFetch } from './client'

/** A list row — never carries `content`. */
export interface NoteSummary {
  id: number
  title: string
  excerpt: string
  tags: string[]
  folderId: string | null
  isPinned: boolean
  archivedAt: string | null
  deletedAt: string | null
  dailyDate: DayKey | null
  wordCount: number
  version: number
  createdAt: string
  updatedAt: string
}

export interface Note extends NoteSummary {
  content: DocNode
  templateKey: string | null
}

export interface NoteListParams {
  status?: NoteListStatus
  /** A folder id, or `none`. */
  folderId?: string
  tag?: string
  pinned?: boolean
  daily?: boolean
  sort?: NoteSortField
  order?: 'asc' | 'desc'
  limit?: number
}

export interface NotePage {
  items: NoteSummary[]
  nextCursor: string | null
}

export interface NoteCounts {
  all: number
  pinned: number
  archived: number
  trashed: number
  daily: number
  folders: Record<string, number>
}

export interface NoteFolder {
  id: string
  name: string
  parentId: string | null
  position: number
  color: string | null
}

export interface NoteSearchHit {
  id: number
  title: string
  /** Matches are wrapped in NOTE_HIGHLIGHT_START / NOTE_HIGHLIGHT_END. */
  snippet: string
  tags: string[]
  folderId: string | null
  updatedAt: string
  rank: number
}

export const NOTE_HIGHLIGHT_START = '⁣[['
export const NOTE_HIGHLIGHT_END = ']]⁣'

export interface NoteGraph {
  nodes: { id: number; label: string; tags: string[]; archived: boolean }[]
  edges: { source: number; target: number }[]
}

export interface NoteRef {
  id: number
  title: string
  trashed: boolean
  archived: boolean
}

export interface NoteVersionSummary {
  version: number
  title: string
  createdAt: string
}

export interface NoteVersion extends NoteVersionSummary {
  content: DocNode
}

export interface CreateNoteInput {
  title?: string
  content?: DocNode
  tags?: string[]
  folderId?: string | null
  templateKey?: string
}

export interface UpdateNoteInput {
  title?: string
  content?: DocNode
  tags?: string[]
  /** Required with title/content/tags; the server answers 409 if the note moved on. */
  version?: number
  isPinned?: boolean
  folderId?: string | null
}

export type BulkNoteAction = 'trash' | 'restore' | 'archive' | 'unarchive' | 'move' | 'purge'

const BASE = '/productivity/notes'

const qs = (params: object) => {
  const s = new URLSearchParams()
  for (const [k, v] of Object.entries(params))
    if (v !== undefined && v !== null && v !== false) s.set(k, String(v))
  const out = s.toString()
  return out ? `?${out}` : ''
}
const json = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body)
})

export const notesApi = {
  list: (params: NoteListParams & { cursor?: string | null } = {}) =>
    apiFetch<NotePage>(`${BASE}${qs(params)}`),
  counts: () => apiFetch<NoteCounts>(`${BASE}/counts`),
  get: (id: number) => apiFetch<Note>(`${BASE}/${id}`),
  create: (input: CreateNoteInput) => apiFetch<Note>(BASE, json('POST', input)),
  update: (id: number, input: UpdateNoteInput) =>
    apiFetch<Note>(`${BASE}/${id}`, json('PATCH', input)),
  /**
   * The same PATCH, sent with `keepalive` so it survives the page closing (visibilitychange /
   * pagehide). Browsers cap keepalive bodies at 64 KB, so larger saves return `false` and the
   * caller relies on its local draft instead.
   */
  flushUpdate: (id: number, input: UpdateNoteInput): boolean => {
    const body = JSON.stringify(input)
    if (body.length > 60_000) return false
    void fetch(`/api${BASE}/${id}`, {
      method: 'PATCH',
      body,
      keepalive: true,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' }
    }).catch(() => undefined)
    return true
  },
  trash: (id: number) => apiFetch<Note>(`${BASE}/${id}`, json('DELETE')),
  restore: (id: number) => apiFetch<Note>(`${BASE}/${id}/restore`, json('POST')),
  purge: (id: number) => apiFetch<{ id: number }>(`${BASE}/${id}/purge`, json('DELETE')),
  emptyTrash: () => apiFetch<{ deleted: number }>(`${BASE}/trash/empty`, json('POST')),
  archive: (id: number) => apiFetch<Note>(`${BASE}/${id}/archive`, json('POST')),
  unarchive: (id: number) => apiFetch<Note>(`${BASE}/${id}/unarchive`, json('POST')),
  duplicate: (id: number) => apiFetch<Note>(`${BASE}/${id}/duplicate`, json('POST')),
  bulk: (ids: number[], action: BulkNoteAction, folderId?: string | null) =>
    apiFetch<{ count: number }>(`${BASE}/bulk`, json('POST', { ids, action, folderId })),

  search: (q: string, limit = 20) => apiFetch<NoteSearchHit[]>(`${BASE}/search${qs({ q, limit })}`),
  daily: (params: { date?: DayKey; today: DayKey }) => apiFetch<Note>(`${BASE}/daily${qs(params)}`),
  refs: (ids: number[]) => apiFetch<NoteRef[]>(`${BASE}/refs${qs({ ids: ids.join(',') })}`),
  backlinks: (id: number) => apiFetch<NoteSummary[]>(`${BASE}/${id}/backlinks`),
  graph: () => apiFetch<NoteGraph>(`${BASE}/graph`),
  tags: () => apiFetch<{ tag: string; count: number }[]>(`${BASE}/tags`),
  renameTag: (from: string, to: string) =>
    apiFetch<{ updated: number }>(`${BASE}/tags`, json('PATCH', { from, to })),

  versions: (id: number) => apiFetch<NoteVersionSummary[]>(`${BASE}/${id}/versions`),
  version: (id: number, version: number) =>
    apiFetch<NoteVersion>(`${BASE}/${id}/versions/${version}`),
  restoreVersion: (id: number, version: number) =>
    apiFetch<Note>(`${BASE}/${id}/versions/${version}/restore`, json('PUT')),

  exportAll: () =>
    apiFetch<{ exportedAt: string; version: number; notes: Note[] }>(`${BASE}/export`),
  importMany: (notes: { title: string; content: DocNode; tags?: string[] }[]) =>
    apiFetch<{ imported: number }>(`${BASE}/import`, json('POST', { notes })),

  folders: () => apiFetch<NoteFolder[]>(`${BASE}/folders`),
  createFolder: (name: string, parentId?: string | null) =>
    apiFetch<NoteFolder>(`${BASE}/folders`, json('POST', { name, parentId })),
  updateFolder: (
    id: string,
    input: { name?: string; parentId?: string | null; color?: string | null }
  ) => apiFetch<NoteFolder>(`${BASE}/folders/${id}`, json('PATCH', input)),
  deleteFolder: (id: string) => apiFetch<{ id: string }>(`${BASE}/folders/${id}`, json('DELETE')),
  reorderFolders: (ids: string[]) =>
    apiFetch<NoteFolder[]>(`${BASE}/folders/reorder`, json('PATCH', { ids }))
}

/** True when a request failed because the server rejected a stale version. */
export function isConflict(err: unknown): boolean {
  return err instanceof ApiError && err.statusCode === 409
}

/** True for failures with no HTTP response (offline, DNS, CORS) — worth retrying later. */
export function isNetworkError(err: unknown): boolean {
  return (
    !(err instanceof ApiError) &&
    (typeof navigator === 'undefined' ||
      !navigator.onLine ||
      err instanceof TypeError ||
      (err as { isAxiosError?: boolean })?.isAxiosError === true)
  )
}
