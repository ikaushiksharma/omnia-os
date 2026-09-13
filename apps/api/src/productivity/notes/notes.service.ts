import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  PayloadTooLargeException
} from '@nestjs/common'
import {
  type DocNode,
  dailyNoteDoc,
  dayKeyToLocalDate,
  docToPlainText,
  emptyDoc,
  excerptOf,
  extractWikilinkIds,
  findNoteTemplate,
  isDocNode,
  NOTE_DEFAULT_TITLE,
  NOTE_TITLE_MAX,
  NOTE_TRASH_RETENTION_DAYS,
  NOTE_VERSION_INTERVAL_MS,
  NOTE_VERSIONS_KEPT,
  normalizeTags,
  wordCount
} from '@repo/core'
import { ClockService } from '../../common/clock/clock.service'
import { PrismaService } from '../../common/prisma/prisma.service'
import { Prisma } from '../../generated/prisma/client'
import type {
  BulkNotesDto,
  CreateNoteDto,
  DailyNoteQueryDto,
  ImportNotesDto,
  ListNotesQueryDto,
  UpdateNoteDto
} from './dto/note.dto'
import { NOTE_SUMMARY_SELECT, type NoteDto, toNoteDto, toSummaryDto } from './notes.types'

type Tx = Prisma.TransactionClient

/** A generous cap well under the 2 MB request limit; a note this long is a book. */
const MAX_CONTENT_BYTES = 1_500_000
const DEFAULT_PAGE = 50
const MAX_PAGE = 100

function assertDoc(content: unknown): DocNode {
  if (!isDocNode(content)) throw new BadRequestException('content must be a ProseMirror document')
  if (JSON.stringify(content).length > MAX_CONTENT_BYTES) {
    throw new PayloadTooLargeException(
      'This note is too large to save — split it into smaller notes'
    )
  }
  return content
}

/** Everything the server keeps in step with `content`. */
function derive(content: DocNode) {
  const plainText = docToPlainText(content)
  return { plainText, excerpt: excerptOf(plainText), wordCount: wordCount(plainText) }
}

const cleanTitle = (title: string | undefined | null) =>
  title?.trim().slice(0, NOTE_TITLE_MAX) || NOTE_DEFAULT_TITLE

// ── Keyset cursors ──────────────────────────────────────────────────────────
// Pages are ordered by (isPinned, sort field, id); the cursor is the last row's tuple, so a
// page never skips or repeats rows while notes are being edited.

type SortValue = string | number | boolean
interface CursorKey {
  field: 'isPinned' | 'updatedAt' | 'createdAt' | 'title' | 'id'
  dir: 'asc' | 'desc'
}

function encodeCursor(values: SortValue[]): string {
  return Buffer.from(JSON.stringify(values)).toString('base64url')
}

function decodeCursor(cursor: string, keys: CursorKey[]): SortValue[] {
  try {
    const values = JSON.parse(Buffer.from(cursor, 'base64url').toString()) as SortValue[]
    if (!Array.isArray(values) || values.length !== keys.length) throw new Error()
    return values
  } catch {
    throw new BadRequestException('Invalid cursor')
  }
}

/** `(k1, k2, …) > (v1, v2, …)` in each key's own direction, as a Prisma OR-chain. */
function afterCursor(keys: CursorKey[], values: SortValue[]): Prisma.NoteWhereInput {
  const cast = (k: CursorKey, v: SortValue) =>
    k.field === 'updatedAt' || k.field === 'createdAt' ? new Date(v as string) : v
  const beyond = (key: CursorKey, v: SortValue): Prisma.NoteWhereInput => {
    // Booleans have no gt/lt filter: "after true, descending" is simply false.
    if (key.field === 'isPinned') {
      const next = key.dir === 'desc' ? (v ? false : null) : v ? null : true
      return next === null ? { id: { lt: 0 } } : { isPinned: next }
    }
    return { [key.field]: { [key.dir === 'asc' ? 'gt' : 'lt']: cast(key, v) } }
  }
  return {
    OR: keys.map((key, i) => ({
      AND: [
        ...keys.slice(0, i).map((prev, j) => ({ [prev.field]: cast(prev, values[j]!) })),
        beyond(key, values[i]!)
      ]
    }))
  }
}

@Injectable()
export class NotesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService
  ) {}

  // ── Reads ───────────────────────────────────────────────────────────────────

  async list(userId: string, q: ListNotesQueryDto) {
    const status = q.status ?? 'active'
    const sort = q.sort ?? 'updatedAt'
    const order = q.order ?? (sort === 'title' ? 'asc' : 'desc')
    const limit = Math.min(MAX_PAGE, Math.max(1, Number(q.limit ?? DEFAULT_PAGE)))

    const where: Prisma.NoteWhereInput = {
      userId,
      ...(status === 'trashed'
        ? { deletedAt: { not: null } }
        : { deletedAt: null, archivedAt: status === 'archived' ? { not: null } : null }),
      ...(q.folderId ? { folderId: q.folderId === 'none' ? null : q.folderId } : {}),
      ...(q.tag ? { tags: { has: q.tag.toLowerCase() } } : {}),
      ...(q.pinned ? { isPinned: true } : {}),
      ...(q.daily ? { dailyDate: { not: null } } : {})
    }
    // Pinned notes lead the active list; archive and trash are plain lists.
    const keys: CursorKey[] = [
      ...(status === 'active' ? [{ field: 'isPinned', dir: 'desc' } as CursorKey] : []),
      { field: sort, dir: order },
      { field: 'id', dir: order }
    ]
    const rows = await this.prisma.note.findMany({
      where: q.cursor ? { AND: [where, afterCursor(keys, decodeCursor(q.cursor, keys))] } : where,
      orderBy: keys.map((k) => ({ [k.field]: k.dir })),
      take: limit + 1,
      select: NOTE_SUMMARY_SELECT
    })
    const page = rows.slice(0, limit)
    const last = page.at(-1)
    return {
      items: page.map(toSummaryDto),
      nextCursor:
        rows.length > limit && last
          ? encodeCursor(
              keys.map((k) => {
                const v = last[k.field]
                return v instanceof Date ? v.toISOString() : (v as SortValue)
              })
            )
          : null
    }
  }

  /** Counts for the sidebar. */
  async counts(userId: string) {
    const [all, pinned, archived, trashed, daily, byFolder] = await Promise.all([
      this.prisma.note.count({ where: { userId, deletedAt: null, archivedAt: null } }),
      this.prisma.note.count({
        where: { userId, deletedAt: null, archivedAt: null, isPinned: true }
      }),
      this.prisma.note.count({ where: { userId, deletedAt: null, archivedAt: { not: null } } }),
      this.prisma.note.count({ where: { userId, deletedAt: { not: null } } }),
      this.prisma.note.count({ where: { userId, deletedAt: null, dailyDate: { not: null } } }),
      this.prisma.note.groupBy({
        by: ['folderId'],
        where: { userId, deletedAt: null, archivedAt: null },
        _count: { _all: true }
      })
    ])
    return {
      all,
      pinned,
      archived,
      trashed,
      daily,
      folders: Object.fromEntries(byFolder.map((g) => [g.folderId ?? 'none', g._count._all]))
    }
  }

  async findOne(userId: string, id: number): Promise<NoteDto> {
    return toNoteDto(await this.owned(userId, id))
  }

  async tags(userId: string) {
    return this.prisma.$queryRaw<{ tag: string; count: number }[]>`
      SELECT tag, COUNT(*)::int AS count
      FROM note, unnest(tags) AS tag
      WHERE "userId" = ${userId} AND "deletedAt" IS NULL
      GROUP BY tag
      ORDER BY count DESC, tag ASC`
  }

  // ── Writes ──────────────────────────────────────────────────────────────────

  async create(userId: string, dto: CreateNoteDto): Promise<NoteDto> {
    const template = dto.templateKey ? findNoteTemplate(dto.templateKey) : undefined
    if (dto.templateKey && !template) throw new BadRequestException('Unknown template')
    const content = dto.content ? assertDoc(dto.content) : (template?.build() ?? emptyDoc())
    if (dto.folderId) await this.ownedFolder(userId, dto.folderId)

    const note = await this.prisma.$transaction(async (tx) => {
      const created = await tx.note.create({
        data: {
          userId,
          title: cleanTitle(dto.title ?? template?.title),
          content: content as Prisma.InputJsonValue,
          ...derive(content),
          tags: normalizeTags([...(template?.tags ?? []), ...(dto.tags ?? [])]),
          folderId: dto.folderId ?? null,
          templateKey: template?.key ?? null
        }
      })
      await this.syncLinks(tx, userId, created.id, content)
      return created
    })
    return toNoteDto(note)
  }

  async update(userId: string, id: number, dto: UpdateNoteDto): Promise<NoteDto> {
    const existing = await this.owned(userId, id)
    if (existing.deletedAt)
      throw new BadRequestException('Restore the note from the trash to edit it')
    const contentChange =
      dto.title !== undefined || dto.content !== undefined || dto.tags !== undefined
    if (contentChange && dto.version === undefined) {
      throw new BadRequestException('version is required when changing title, content or tags')
    }
    const content = dto.content !== undefined ? assertDoc(dto.content) : undefined
    if (dto.folderId) await this.ownedFolder(userId, dto.folderId)

    const data: Prisma.NoteUpdateManyMutationInput & { folderId?: string | null } = {
      ...(dto.title !== undefined && { title: cleanTitle(dto.title) }),
      ...(content && { content: content as Prisma.InputJsonValue, ...derive(content) }),
      ...(dto.tags !== undefined && { tags: normalizeTags(dto.tags) }),
      ...(dto.isPinned !== undefined && { isPinned: dto.isPinned }),
      ...(dto.folderId !== undefined && { folderId: dto.folderId }),
      ...(contentChange && { version: { increment: 1 } })
    }

    const note = await this.prisma.$transaction(async (tx) => {
      if (contentChange) await this.maybeSnapshot(tx, existing, dto.title)
      // Scoping the write by version makes the check and the write one atomic statement.
      const { count } = await tx.note.updateMany({
        where: { id, userId, deletedAt: null, ...(contentChange ? { version: dto.version } : {}) },
        data
      })
      if (count === 0) {
        throw new ConflictException(
          'This note was changed somewhere else. Reload to see the latest version.'
        )
      }
      if (content) await this.syncLinks(tx, userId, id, content)
      return tx.note.findUniqueOrThrow({ where: { id } })
    })
    return toNoteDto(note)
  }

  async setArchived(userId: string, id: number, archived: boolean) {
    await this.owned(userId, id)
    const note = await this.prisma.note.update({
      where: { id },
      data: { archivedAt: archived ? new Date() : null, ...(archived && { isPinned: false }) }
    })
    return toNoteDto(note)
  }

  /** Moves to the trash; purged after 30 days. */
  async trash(userId: string, id: number) {
    await this.owned(userId, id)
    return toNoteDto(
      await this.prisma.note.update({ where: { id }, data: { deletedAt: new Date() } })
    )
  }

  async restore(userId: string, id: number) {
    await this.owned(userId, id)
    return toNoteDto(await this.prisma.note.update({ where: { id }, data: { deletedAt: null } }))
  }

  async purge(userId: string, id: number) {
    const { count } = await this.prisma.note.deleteMany({
      where: { id, userId, deletedAt: { not: null } }
    })
    if (count === 0) throw new NotFoundException('Note not found in the trash')
    return { id }
  }

  async emptyTrash(userId: string) {
    const { count } = await this.prisma.note.deleteMany({
      where: { userId, deletedAt: { not: null } }
    })
    return { deleted: count }
  }

  async bulk(userId: string, dto: BulkNotesDto) {
    const where = { id: { in: dto.ids }, userId }
    switch (dto.action) {
      case 'trash':
        return this.prisma.note.updateMany({ where, data: { deletedAt: new Date() } })
      case 'restore':
        return this.prisma.note.updateMany({ where, data: { deletedAt: null } })
      case 'archive':
        return this.prisma.note.updateMany({
          where,
          data: { archivedAt: new Date(), isPinned: false }
        })
      case 'unarchive':
        return this.prisma.note.updateMany({ where, data: { archivedAt: null } })
      case 'purge':
        return this.prisma.note.deleteMany({ where: { ...where, deletedAt: { not: null } } })
      case 'move':
        if (dto.folderId) await this.ownedFolder(userId, dto.folderId)
        return this.prisma.note.updateMany({ where, data: { folderId: dto.folderId ?? null } })
    }
  }

  async duplicate(userId: string, id: number): Promise<NoteDto> {
    const source = await this.owned(userId, id)
    return this.create(userId, {
      title: `${source.title} (copy)`,
      content: source.content as Record<string, unknown>,
      tags: source.tags,
      folderId: source.folderId
    })
  }

  /** The note for a calendar day, created from the daily template on first open. */
  async daily(userId: string, q: DailyNoteQueryDto): Promise<NoteDto> {
    const today = await this.clock.resolveToday(userId, q.today)
    const date = q.date ?? today
    const existing = await this.prisma.note.findUnique({
      where: { userId_dailyDate: { userId, dailyDate: date } }
    })
    if (existing) {
      // A daily note sent to the trash comes back when the day is opened again.
      return toNoteDto(
        existing.deletedAt
          ? await this.prisma.note.update({ where: { id: existing.id }, data: { deletedAt: null } })
          : existing
      )
    }
    const content = dailyNoteDoc()
    const title = dayKeyToLocalDate(date).toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
    try {
      const note = await this.prisma.note.create({
        data: {
          userId,
          title,
          dailyDate: date,
          templateKey: 'daily',
          content: content as Prisma.InputJsonValue,
          ...derive(content),
          tags: ['daily']
        }
      })
      return toNoteDto(note)
    } catch (err) {
      // Two tabs opening today's note at once: the unique key lets one win.
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        return toNoteDto(
          await this.prisma.note.findUniqueOrThrow({
            where: { userId_dailyDate: { userId, dailyDate: date } }
          })
        )
      }
      throw err
    }
  }

  async renameTag(userId: string, from: string, to: string) {
    const source = normalizeTags([from])[0]
    if (!source) throw new BadRequestException('from must be a tag')
    const target = normalizeTags([to])[0]
    const notes = await this.prisma.note.findMany({
      where: { userId, tags: { has: source } },
      select: { id: true, tags: true }
    })
    await this.prisma.$transaction(
      notes.map((n) =>
        this.prisma.note.update({
          where: { id: n.id },
          data: { tags: normalizeTags(n.tags.map((t) => (t === source ? (target ?? '') : t))) }
        })
      )
    )
    return { updated: notes.length }
  }

  // ── Links & graph ───────────────────────────────────────────────────────────

  /** Current titles for wikilinks, so renamed or trashed targets display correctly. */
  async refs(userId: string, ids: number[]) {
    if (ids.length === 0) return []
    const rows = await this.prisma.note.findMany({
      where: { userId, id: { in: ids.slice(0, 500) } },
      select: { id: true, title: true, deletedAt: true, archivedAt: true }
    })
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      trashed: r.deletedAt !== null,
      archived: r.archivedAt !== null
    }))
  }

  async backlinks(userId: string, id: number) {
    await this.owned(userId, id)
    const links = await this.prisma.noteLink.findMany({
      where: { targetNoteId: id, sourceNote: { userId, deletedAt: null } },
      select: { sourceNote: { select: NOTE_SUMMARY_SELECT } },
      orderBy: { sourceNote: { updatedAt: 'desc' } }
    })
    return links.map((l) => toSummaryDto(l.sourceNote))
  }

  async graph(userId: string) {
    const [notes, links] = await Promise.all([
      this.prisma.note.findMany({
        where: { userId, deletedAt: null },
        select: { id: true, title: true, tags: true, archivedAt: true }
      }),
      this.prisma.noteLink.findMany({
        where: { sourceNote: { userId, deletedAt: null }, targetNote: { userId, deletedAt: null } },
        select: { sourceNoteId: true, targetNoteId: true }
      })
    ])
    return {
      nodes: notes.map((n) => ({
        id: n.id,
        label: n.title,
        tags: n.tags,
        archived: n.archivedAt !== null
      })),
      edges: links.map((l) => ({ source: l.sourceNoteId, target: l.targetNoteId }))
    }
  }

  // ── Versions ────────────────────────────────────────────────────────────────

  async versions(userId: string, id: number) {
    await this.owned(userId, id)
    const rows = await this.prisma.noteVersion.findMany({
      where: { noteId: id },
      orderBy: { version: 'desc' },
      select: { version: true, title: true, createdAt: true }
    })
    return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))
  }

  async version(userId: string, id: number, version: number) {
    await this.owned(userId, id)
    const row = await this.prisma.noteVersion.findUnique({
      where: { noteId_version: { noteId: id, version } }
    })
    if (!row) throw new NotFoundException('Version not found')
    return {
      version: row.version,
      title: row.title,
      content: row.content,
      createdAt: row.createdAt.toISOString()
    }
  }

  /** Restoring snapshots the current state first, so a restore can itself be undone. */
  async restoreVersion(userId: string, id: number, version: number): Promise<NoteDto> {
    const current = await this.owned(userId, id)
    const snap = await this.prisma.noteVersion.findUnique({
      where: { noteId_version: { noteId: id, version } }
    })
    if (!snap) throw new NotFoundException('Version not found')
    const content = assertDoc(snap.content)
    const note = await this.prisma.$transaction(async (tx) => {
      await this.snapshot(tx, current)
      const updated = await tx.note.update({
        where: { id },
        data: {
          title: snap.title,
          content: content as Prisma.InputJsonValue,
          ...derive(content),
          version: { increment: 1 },
          deletedAt: null
        }
      })
      await this.syncLinks(tx, userId, id, content)
      return updated
    })
    return toNoteDto(note)
  }

  // ── Import / export ─────────────────────────────────────────────────────────

  async exportAll(userId: string) {
    const notes = await this.prisma.note.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'asc' }
    })
    return { exportedAt: new Date().toISOString(), version: 1, notes: notes.map(toNoteDto) }
  }

  async importMany(userId: string, dto: ImportNotesDto) {
    let imported = 0
    for (const item of dto.notes) {
      await this.create(userId, { title: item.title, content: item.content, tags: item.tags })
      imported++
    }
    return { imported }
  }

  /** Called hourly by the cron. */
  async purgeExpiredTrash(now = new Date()) {
    const cutoff = new Date(now.getTime() - NOTE_TRASH_RETENTION_DAYS * 86_400_000)
    const { count } = await this.prisma.note.deleteMany({ where: { deletedAt: { lt: cutoff } } })
    return { purged: count }
  }

  // ── Internals ───────────────────────────────────────────────────────────────

  private async owned(userId: string, id: number) {
    const note = await this.prisma.note.findFirst({ where: { id, userId } })
    if (!note) throw new NotFoundException('Note not found')
    return note
  }

  private async ownedFolder(userId: string, folderId: string) {
    const folder = await this.prisma.noteFolder.findFirst({
      where: { id: folderId, userId },
      select: { id: true }
    })
    if (!folder) throw new NotFoundException('Folder not found')
  }

  /**
   * Links are derived from the wikilink nodes in `content` and diffed against what's stored, in
   * the same transaction as the content write — they can never disagree with the text.
   */
  private async syncLinks(tx: Tx, userId: string, noteId: number, content: DocNode) {
    const wanted = extractWikilinkIds(content).filter((id) => id !== noteId)
    const valid = wanted.length
      ? (
          await tx.note.findMany({ where: { id: { in: wanted }, userId }, select: { id: true } })
        ).map((n) => n.id)
      : []
    await tx.noteLink.deleteMany({
      where: { sourceNoteId: noteId, targetNoteId: { notIn: valid } }
    })
    if (valid.length) {
      await tx.noteLink.createMany({
        data: valid.map((targetNoteId) => ({ sourceNoteId: noteId, targetNoteId })),
        skipDuplicates: true
      })
    }
  }

  /**
   * Keeps the pre-edit state when an editing session starts (no snapshot in the last 10
   * minutes) or when the title changes, then trims history to the newest 50.
   */
  private async maybeSnapshot(
    tx: Tx,
    existing: { id: number; title: string; content: unknown; version: number },
    nextTitle?: string
  ) {
    const last = await tx.noteVersion.findFirst({
      where: { noteId: existing.id },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true }
    })
    const titleChanged = nextTitle !== undefined && cleanTitle(nextTitle) !== existing.title
    if (last && Date.now() - last.createdAt.getTime() < NOTE_VERSION_INTERVAL_MS && !titleChanged)
      return
    await this.snapshot(tx, existing)
  }

  private async snapshot(
    tx: Tx,
    note: { id: number; title: string; content: unknown; version: number }
  ) {
    await tx.noteVersion.upsert({
      where: { noteId_version: { noteId: note.id, version: note.version } },
      create: {
        noteId: note.id,
        version: note.version,
        title: note.title,
        content: note.content as Prisma.InputJsonValue
      },
      update: {}
    })
    const stale = await tx.noteVersion.findMany({
      where: { noteId: note.id },
      orderBy: { version: 'desc' },
      skip: NOTE_VERSIONS_KEPT,
      select: { id: true }
    })
    if (stale.length)
      await tx.noteVersion.deleteMany({ where: { id: { in: stale.map((s) => s.id) } } })
  }
}
