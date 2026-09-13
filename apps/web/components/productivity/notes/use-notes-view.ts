'use client'

import type { NoteListParams } from '@repo/api-client'
import type { NoteSortField } from '@repo/core'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useMemo } from 'react'

export type NotesViewKind = 'all' | 'pinned' | 'daily' | 'archived' | 'trash'

export interface NotesView {
  kind: NotesViewKind
  folderId: string | null
  tag: string | null
  q: string
  sort: NoteSortField
}

/**
 * Which list is showing lives in the URL (?view, ?folder, ?tag, ?q, ?sort), so it survives
 * opening a note, reloads and back/forward, and can be linked to.
 */
export function useNotesView() {
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const view: NotesView = useMemo(
    () => ({
      kind: (['all', 'pinned', 'daily', 'archived', 'trash'].includes(params.get('view') ?? '')
        ? params.get('view')
        : 'all') as NotesViewKind,
      folderId: params.get('folder'),
      tag: params.get('tag'),
      q: params.get('q') ?? '',
      sort: (['updatedAt', 'createdAt', 'title'].includes(params.get('sort') ?? '')
        ? params.get('sort')
        : 'updatedAt') as NoteSortField
    }),
    [params]
  )

  const listParams: NoteListParams = useMemo(
    () => ({
      status: view.kind === 'archived' ? 'archived' : view.kind === 'trash' ? 'trashed' : 'active',
      ...(view.kind === 'pinned' && { pinned: true }),
      ...(view.kind === 'daily' && { daily: true }),
      ...(view.folderId && view.kind === 'all' && { folderId: view.folderId }),
      ...(view.tag && view.kind === 'all' && { tag: view.tag }),
      sort: view.sort,
      limit: 50
    }),
    [view]
  )

  /** Query string to carry the current list context onto note links. */
  const search = params.toString()

  const setView = useCallback(
    (next: Partial<NotesView>, options: { toList?: boolean } = {}) => {
      const merged = { ...view, ...next }
      const s = new URLSearchParams()
      if (merged.kind !== 'all') s.set('view', merged.kind)
      if (merged.folderId) s.set('folder', merged.folderId)
      if (merged.tag) s.set('tag', merged.tag)
      if (merged.q) s.set('q', merged.q)
      if (merged.sort !== 'updatedAt') s.set('sort', merged.sort)
      const base = options.toList ? '/productivity/notes' : pathname
      const qs = s.toString()
      router.replace(qs ? `${base}?${qs}` : base, { scroll: false })
    },
    [view, pathname, router]
  )

  const noteHref = useCallback(
    (id: number) => `/productivity/notes/${id}${search ? `?${search}` : ''}`,
    [search]
  )

  return { view, listParams, setView, noteHref, search }
}
