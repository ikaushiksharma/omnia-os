import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'

/** Snippet highlight delimiters — characters that never occur in notes, so the client can split on them safely. */
export const HIGHLIGHT_START = '⁣[['
export const HIGHLIGHT_END = ']]⁣'

/**
 * "meet notes" → `meet:* & notes:*`. Only letters and digits survive, so the query can't
 * inject tsquery syntax; the prefix operator makes results appear while typing.
 */
export function toPrefixQuery(q: string): string | null {
  const terms = q
    .split(/\s+/)
    .map((t) => t.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter(Boolean)
    .slice(0, 8)
  return terms.length ? terms.map((t) => `${t}:*`).join(' & ') : null
}

export interface NoteSearchHit {
  id: number
  title: string
  snippet: string
  tags: string[]
  folderId: string | null
  updatedAt: string
  rank: number
}

@Injectable()
export class NotesSearchService {
  constructor(private readonly prisma: PrismaService) {}

  /** Ranked full-text search over title (weight A) and body (weight B) via the generated tsvector. */
  async search(userId: string, q: string, limit = 20): Promise<NoteSearchHit[]> {
    const tsquery = toPrefixQuery(q)
    if (!tsquery) return []
    const options = `MaxFragments=2, MaxWords=18, MinWords=6, FragmentDelimiter=" … ", StartSel=${HIGHLIGHT_START}, StopSel=${HIGHLIGHT_END}`
    const rows = await this.prisma.$queryRaw<
      {
        id: number
        title: string
        snippet: string
        tags: string[]
        folderId: string | null
        updatedAt: Date
        rank: number
      }[]
    >`
      SELECT id, title, tags, "folderId", "updatedAt",
             ts_headline('english', "plainText", query, ${options}) AS snippet,
             ts_rank_cd("searchVector", query)::float AS rank
      FROM note, to_tsquery('english', ${tsquery}) AS query
      WHERE "userId" = ${userId} AND "deletedAt" IS NULL AND "searchVector" @@ query
      ORDER BY rank DESC, "updatedAt" DESC
      LIMIT ${Math.min(50, Math.max(1, limit))}`
    return rows.map((r) => ({ ...r, updatedAt: r.updatedAt.toISOString() }))
  }
}
