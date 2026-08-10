import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { Note } from '../../generated/prisma/client'
import { CreateNoteDto } from './dto/create-note.dto'
import { UpdateNoteDto } from './dto/update-note.dto'
@Injectable()
export class NotesService {
  private readonly logger = new Logger(NotesService.name)

  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateNoteDto): Promise<Note> {
    this.logger.log(`Creating note: "${dto.title}" for user ${userId}`)
    return this.prisma.note.create({
      data: {
        title: dto.title,
        content: dto.content,
        userId,
        tags: dto.tags ?? []
      }
    })
  }

  async findAll(userId: string): Promise<Note[]> {
    this.logger.log(`Fetching all notes for user ${userId}`)
    return this.prisma.note.findMany({ where: { userId }, orderBy: { updatedAt: 'desc' } })
  }

  async findOne(userId: string, id: number): Promise<Note> {
    this.logger.log(`Fetching note id=${id} for user ${userId}`)
    const note = await this.prisma.note.findFirst({ where: { id, userId } })
    if (!note) {
      throw new NotFoundException(`Note #${id} not found`)
    }
    return note
  }

  async update(userId: string, id: number, dto: UpdateNoteDto): Promise<Note> {
    this.logger.log(`Updating note id=${id} for user ${userId}`)
    await this.findOne(userId, id) // throws NotFoundException if missing
    return this.prisma.note.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.content !== undefined && { content: dto.content }),
        ...(dto.tags !== undefined && { tags: dto.tags })
      }
    })
  }

  async remove(userId: string, id: number): Promise<Note> {
    this.logger.log(`Removing note id=${id} for user ${userId}`)
    await this.findOne(userId, id) // throws NotFoundException if missing
    return this.prisma.note.delete({ where: { id } })
  }

  // ── Note Linking ──────────────────────────────────────────────────────────

  async syncLinks(userId: string, noteId: number, targetIds: number[]): Promise<void> {
    await this.findOne(userId, noteId)

    // Delete old links from this source
    await this.prisma.noteLink.deleteMany({ where: { sourceNoteId: noteId } })

    if (targetIds.length === 0) return

    // Validate all targets belong to user
    const targets = await this.prisma.note.findMany({
      where: { id: { in: targetIds }, userId },
      select: { id: true }
    })
    const validIds = targets.map((t) => t.id).filter((id) => id !== noteId)

    await this.prisma.noteLink.createMany({
      data: validIds.map((targetNoteId) => ({ sourceNoteId: noteId, targetNoteId })),
      skipDuplicates: true
    })
  }

  async getBacklinks(userId: string, noteId: number) {
    await this.findOne(userId, noteId)
    const links = await this.prisma.noteLink.findMany({
      where: { targetNoteId: noteId },
      include: { sourceNote: { select: { id: true, title: true, updatedAt: true } } }
    })
    return links.map((l) => l.sourceNote)
  }

  async getGraph(userId: string) {
    const notes = await this.prisma.note.findMany({
      where: { userId },
      select: { id: true, title: true }
    })
    const links = await this.prisma.noteLink.findMany({
      where: { sourceNote: { userId } },
      select: { sourceNoteId: true, targetNoteId: true }
    })

    return {
      nodes: notes.map((n) => ({ id: n.id, label: n.title })),
      edges: links.map((l) => ({ source: l.sourceNoteId, target: l.targetNoteId }))
    }
  }
}
