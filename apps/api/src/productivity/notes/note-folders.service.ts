import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import type { CreateFolderDto, UpdateFolderDto } from './dto/folder.dto'

@Injectable()
export class NoteFoldersService {
  constructor(private readonly prisma: PrismaService) {}

  /** Flat list; the client builds the tree from `parentId`. */
  list(userId: string) {
    return this.prisma.noteFolder.findMany({
      where: { userId },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
      select: { id: true, name: true, parentId: true, position: true, color: true }
    })
  }

  async create(userId: string, dto: CreateFolderDto) {
    const name = dto.name.trim()
    if (!name) throw new BadRequestException('name must not be empty')
    if (dto.parentId) await this.owned(userId, dto.parentId)
    const { _max } = await this.prisma.noteFolder.aggregate({
      where: { userId, parentId: dto.parentId ?? null },
      _max: { position: true }
    })
    return this.prisma.noteFolder.create({
      data: { userId, name, parentId: dto.parentId ?? null, position: (_max.position ?? -1) + 1 },
      select: { id: true, name: true, parentId: true, position: true, color: true }
    })
  }

  async update(userId: string, id: string, dto: UpdateFolderDto) {
    await this.owned(userId, id)
    if (dto.parentId) await this.assertNotDescendant(userId, id, dto.parentId)
    if (dto.name !== undefined && !dto.name.trim())
      throw new BadRequestException('name must not be empty')
    return this.prisma.noteFolder.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name.trim() }),
        ...(dto.parentId !== undefined && { parentId: dto.parentId }),
        ...(dto.color !== undefined && { color: dto.color })
      },
      select: { id: true, name: true, parentId: true, position: true, color: true }
    })
  }

  /** Subfolders go with it; notes inside any of them move to "no folder" (FK SET NULL). */
  async remove(userId: string, id: string) {
    const { count } = await this.prisma.noteFolder.deleteMany({ where: { id, userId } })
    if (count === 0) throw new NotFoundException('Folder not found')
    return { id }
  }

  async reorder(userId: string, ids: string[]) {
    const owned = await this.prisma.noteFolder.count({ where: { userId, id: { in: ids } } })
    if (owned !== new Set(ids).size) throw new NotFoundException('One or more folders not found')
    await this.prisma.$transaction(
      ids.map((id, position) =>
        this.prisma.noteFolder.update({ where: { id }, data: { position } })
      )
    )
    return this.list(userId)
  }

  private async owned(userId: string, id: string) {
    const folder = await this.prisma.noteFolder.findFirst({
      where: { id, userId },
      select: { id: true }
    })
    if (!folder) throw new NotFoundException('Folder not found')
  }

  /** Moving a folder into itself or one of its own subfolders would detach a cycle. */
  private async assertNotDescendant(userId: string, id: string, newParentId: string) {
    const folders = await this.list(userId)
    const parentOf = new Map(folders.map((f) => [f.id, f.parentId]))
    if (!parentOf.has(newParentId)) throw new NotFoundException('Folder not found')
    for (let cur: string | null | undefined = newParentId; cur; cur = parentOf.get(cur)) {
      if (cur === id) throw new BadRequestException('A folder cannot be moved inside itself')
    }
  }
}
