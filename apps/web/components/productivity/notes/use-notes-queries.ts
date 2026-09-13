'use client'

import { type NoteListParams, notesApi } from '@repo/api-client'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { noteKeys } from './notes-keys'

export function useNotesList(params: NoteListParams) {
  return useInfiniteQuery({
    queryKey: noteKeys.list(params),
    queryFn: ({ pageParam }) => notesApi.list({ ...params, cursor: pageParam }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor
  })
}

export function useNoteCounts() {
  return useQuery({ queryKey: noteKeys.counts, queryFn: notesApi.counts })
}

export function useNoteFolders() {
  return useQuery({ queryKey: noteKeys.folders, queryFn: notesApi.folders })
}

export function useNoteTags() {
  return useQuery({ queryKey: noteKeys.tags, queryFn: notesApi.tags })
}

export function useNote(id: number) {
  return useQuery({
    queryKey: noteKeys.detail(id),
    queryFn: () => notesApi.get(id),
    enabled: Number.isInteger(id) && id > 0,
    // Another tab or device may have edited it; the autosave hook merges safely.
    refetchOnWindowFocus: true,
    staleTime: 10_000
  })
}

export function useNoteSearch(q: string) {
  const query = q.trim()
  return useQuery({
    queryKey: noteKeys.search(query),
    queryFn: () => notesApi.search(query),
    enabled: query.length > 0,
    placeholderData: (prev) => prev,
    staleTime: 15_000
  })
}

export function useBacklinks(id: number) {
  return useQuery({ queryKey: noteKeys.backlinks(id), queryFn: () => notesApi.backlinks(id) })
}

/** Current titles of the notes a document links to. */
export function useNoteRefs(ids: number[]) {
  const sorted = [...ids].sort((a, b) => a - b)
  return useQuery({
    queryKey: noteKeys.refs(sorted),
    queryFn: () => notesApi.refs(sorted),
    enabled: sorted.length > 0,
    staleTime: 30_000,
    placeholderData: (prev) => prev
  })
}
