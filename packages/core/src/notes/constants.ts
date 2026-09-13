import type { DocNode } from './types'

export const NOTE_LIST_STATUSES = ['active', 'archived', 'trashed'] as const
export type NoteListStatus = (typeof NOTE_LIST_STATUSES)[number]

export const NOTE_SORT_FIELDS = ['updatedAt', 'createdAt', 'title'] as const
export type NoteSortField = (typeof NOTE_SORT_FIELDS)[number]

export const NOTE_TITLE_MAX = 200
export const NOTE_TAG_MAX = 32
export const NOTE_TAGS_MAX = 20
export const NOTE_EXCERPT_LENGTH = 180
export const NOTE_TRASH_RETENTION_DAYS = 30
export const NOTE_VERSIONS_KEPT = 50
/** A new snapshot is taken when the last one is older than this (or the title changed). */
export const NOTE_VERSION_INTERVAL_MS = 10 * 60 * 1000
export const NOTE_DEFAULT_TITLE = 'Untitled'

export function emptyDoc(): DocNode {
  return { type: 'doc', content: [{ type: 'paragraph' }] }
}

/** Trimmed, lowercased, de-duplicated, length-capped. `Work`, `work ` and `work` are one tag. */
export function normalizeTags(tags: readonly string[]): string[] {
  const out: string[] = []
  for (const raw of tags) {
    const tag = raw.trim().toLowerCase().replace(/\s+/g, '-').slice(0, NOTE_TAG_MAX)
    if (tag && !out.includes(tag)) out.push(tag)
    if (out.length >= NOTE_TAGS_MAX) break
  }
  return out
}

/** A ProseMirror doc root with a content array — anything else is rejected on write. */
export function isDocNode(value: unknown): value is DocNode {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as DocNode).type === 'doc' &&
    Array.isArray((value as DocNode).content)
  )
}
