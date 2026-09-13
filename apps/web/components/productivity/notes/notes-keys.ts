import type { NoteListParams } from '@repo/api-client'

/**
 * React Query keys for notes. Everything lives under `notes`; lists, details and the rest are
 * siblings, so invalidating the lists never refetches an open editor's detail query.
 */
export const noteKeys = {
  all: ['notes'] as const,
  lists: ['notes', 'list'] as const,
  list: (params: NoteListParams) => ['notes', 'list', params] as const,
  counts: ['notes', 'counts'] as const,
  details: ['notes', 'detail'] as const,
  detail: (id: number) => ['notes', 'detail', id] as const,
  refs: (ids: number[]) => ['notes', 'refs', ids] as const,
  allRefs: ['notes', 'refs'] as const,
  backlinks: (id: number) => ['notes', 'backlinks', id] as const,
  allBacklinks: ['notes', 'backlinks'] as const,
  versions: (id: number) => ['notes', 'versions', id] as const,
  search: (q: string) => ['notes', 'search', q] as const,
  graph: ['notes', 'graph'] as const,
  folders: ['notes', 'folders'] as const,
  tags: ['notes', 'tags'] as const
}
