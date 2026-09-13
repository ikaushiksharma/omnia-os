import { BadRequestException, ConflictException, PayloadTooLargeException } from '@nestjs/common'
import { NotesService } from './notes.service'
import { toPrefixQuery } from './notes-search.service'

const doc = (...content: unknown[]) => ({ type: 'doc', content })
const para = (...content: unknown[]) => ({ type: 'paragraph', content })
const text = (t: string) => ({ type: 'text', text: t })
const link = (noteId: number, label: string) => ({ type: 'wikilink', attrs: { noteId, label } })

function setup(existing: Record<string, unknown> = {}) {
  const note = {
    id: 1,
    userId: 'u1',
    title: 'Plan',
    content: doc(para(text('hi'))),
    tags: [],
    version: 3,
    deletedAt: null,
    archivedAt: null,
    folderId: null,
    ...existing
  }
  const tx = {
    note: {
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      findUniqueOrThrow: jest
        .fn()
        .mockResolvedValue({ ...note, version: 4, createdAt: new Date(), updatedAt: new Date() }),
      findMany: jest.fn().mockResolvedValue([{ id: 7 }])
    },
    noteLink: { deleteMany: jest.fn(), createMany: jest.fn() },
    noteVersion: {
      findFirst: jest.fn().mockResolvedValue({ createdAt: new Date() }),
      upsert: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
      deleteMany: jest.fn()
    }
  }
  const prisma = {
    note: { findFirst: jest.fn().mockResolvedValue(note) },
    $transaction: jest.fn((fn: (t: typeof tx) => unknown) => fn(tx))
  }
  const service = new NotesService(prisma as never, {} as never)
  return { service, tx, prisma }
}

describe('NotesService.update', () => {
  it('scopes content writes by version and bumps it', async () => {
    const { service, tx } = setup()
    await service.update('u1', 1, { content: doc(para(text('Hello world'))), version: 3 })
    const call = tx.note.updateMany.mock.calls[0][0]
    expect(call.where).toMatchObject({ id: 1, userId: 'u1', deletedAt: null, version: 3 })
    expect(call.data).toMatchObject({
      plainText: 'Hello world',
      excerpt: 'Hello world',
      wordCount: 2,
      version: { increment: 1 }
    })
  })

  it('returns 409 when the note moved on (stale version)', async () => {
    const { service, tx } = setup()
    tx.note.updateMany.mockResolvedValue({ count: 0 })
    await expect(service.update('u1', 1, { title: 'New', version: 2 })).rejects.toBeInstanceOf(
      ConflictException
    )
  })

  it('requires a version for title/content/tags changes', async () => {
    const { service } = setup()
    await expect(service.update('u1', 1, { title: 'x' })).rejects.toBeInstanceOf(
      BadRequestException
    )
  })

  it('lets metadata changes through without a version, and without bumping it', async () => {
    const { service, tx } = setup()
    await service.update('u1', 1, { isPinned: true })
    const call = tx.note.updateMany.mock.calls[0][0]
    expect(call.where.version).toBeUndefined()
    expect(call.data).toEqual({ isPinned: true })
  })

  it('rejects content that is not a document, or too large', async () => {
    const { service } = setup()
    await expect(service.update('u1', 1, { content: {}, version: 3 })).rejects.toBeInstanceOf(
      BadRequestException
    )
    const huge = doc(para(text('x'.repeat(1_600_000))))
    await expect(service.update('u1', 1, { content: huge, version: 3 })).rejects.toBeInstanceOf(
      PayloadTooLargeException
    )
  })

  it('derives links from wikilink nodes, keeping only notes the user owns', async () => {
    const { service, tx } = setup()
    tx.note.findMany.mockResolvedValue([{ id: 7 }]) // 99 belongs to someone else
    await service.update('u1', 1, {
      content: doc(para(link(7, 'A'), link(99, 'B'), link(1, 'self'))),
      version: 3
    })
    expect(tx.note.findMany).toHaveBeenCalledWith({
      where: { id: { in: [7, 99] }, userId: 'u1' },
      select: { id: true }
    })
    expect(tx.noteLink.deleteMany).toHaveBeenCalledWith({
      where: { sourceNoteId: 1, targetNoteId: { notIn: [7] } }
    })
    expect(tx.noteLink.createMany).toHaveBeenCalledWith({
      data: [{ sourceNoteId: 1, targetNoteId: 7 }],
      skipDuplicates: true
    })
  })

  it('snapshots the pre-edit state when a session starts or the title changes', async () => {
    const { service, tx } = setup()
    await service.update('u1', 1, { content: doc(para(text('a'))), version: 3 })
    expect(tx.noteVersion.upsert).not.toHaveBeenCalled() // last snapshot was just now
    await service.update('u1', 1, { title: 'Renamed', version: 3 })
    expect(tx.noteVersion.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ noteId: 1, version: 3, title: 'Plan' })
      })
    )
  })

  it('refuses to edit a trashed note', async () => {
    const { service } = setup({ deletedAt: new Date() })
    await expect(service.update('u1', 1, { title: 'x', version: 3 })).rejects.toBeInstanceOf(
      BadRequestException
    )
  })
})

describe('toPrefixQuery', () => {
  it('builds a prefix query and strips tsquery syntax', () => {
    expect(toPrefixQuery('meet notes')).toBe('meet:* & notes:*')
    expect(toPrefixQuery("a & b | !c:* ('x')")).toBe('a:* & b:* & c:* & x:*')
    expect(toPrefixQuery('  ')).toBeNull()
    expect(toPrefixQuery('café 2026')).toBe('café:* & 2026:*')
  })
})
