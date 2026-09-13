import type { Note } from '../../generated/prisma/client'

export const NOTE_SUMMARY_SELECT = {
  id: true,
  title: true,
  excerpt: true,
  tags: true,
  folderId: true,
  isPinned: true,
  archivedAt: true,
  deletedAt: true,
  dailyDate: true,
  wordCount: true,
  version: true,
  createdAt: true,
  updatedAt: true
} as const

export type NoteSummaryRow = Pick<Note, keyof typeof NOTE_SUMMARY_SELECT>

/** A list row: never includes `content`, so a list of 500 notes stays small. */
export interface NoteSummaryDto {
  id: number
  title: string
  excerpt: string
  tags: string[]
  folderId: string | null
  isPinned: boolean
  archivedAt: string | null
  deletedAt: string | null
  dailyDate: string | null
  wordCount: number
  version: number
  createdAt: string
  updatedAt: string
}

export interface NoteDto extends NoteSummaryDto {
  content: unknown
  templateKey: string | null
}

export function toSummaryDto(n: NoteSummaryRow): NoteSummaryDto {
  return {
    id: n.id,
    title: n.title,
    excerpt: n.excerpt,
    tags: n.tags,
    folderId: n.folderId,
    isPinned: n.isPinned,
    archivedAt: n.archivedAt?.toISOString() ?? null,
    deletedAt: n.deletedAt?.toISOString() ?? null,
    dailyDate: n.dailyDate,
    wordCount: n.wordCount,
    version: n.version,
    createdAt: n.createdAt.toISOString(),
    updatedAt: n.updatedAt.toISOString()
  }
}

export function toNoteDto(n: Note): NoteDto {
  return { ...toSummaryDto(n), content: n.content, templateKey: n.templateKey }
}
