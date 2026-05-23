import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../common/prisma/prisma.service";
import { CreateNoteDto } from "./dto/create-note.dto";
import { UpdateNoteDto } from "./dto/update-note.dto";
import { Note } from "../../generated/prisma/client";
@Injectable()
export class NotesService {
  private readonly logger = new Logger(NotesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateNoteDto): Promise<Note> {
    this.logger.log(`Creating note: "${dto.title}" for user ${userId}`);
    return this.prisma.note.create({
      data: {
        title: dto.title,
        content: dto.content,
        userId,
        tags: dto.tags ?? [],
      },
    });
  }

  async findAll(userId: string): Promise<Note[]> {
    this.logger.log(`Fetching all notes for user ${userId}`);
    return this.prisma.note.findMany({ where: { userId }, orderBy: { updatedAt: "desc" } });
  }

  async findOne(userId: string, id: number): Promise<Note> {
    this.logger.log(`Fetching note id=${id} for user ${userId}`);
    const note = await this.prisma.note.findFirst({ where: { id, userId } });
    if (!note) {
      throw new NotFoundException(`Note #${id} not found`);
    }
    return note;
  }

  async update(userId: string, id: number, dto: UpdateNoteDto): Promise<Note> {
    this.logger.log(`Updating note id=${id} for user ${userId}`);
    await this.findOne(userId, id); // throws NotFoundException if missing
    return this.prisma.note.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.content !== undefined && { content: dto.content }),
        ...(dto.tags !== undefined && { tags: dto.tags }),
      },
    });
  }

  async remove(userId: string, id: number): Promise<Note> {
    this.logger.log(`Removing note id=${id} for user ${userId}`);
    await this.findOne(userId, id); // throws NotFoundException if missing
    return this.prisma.note.delete({ where: { id } });
  }
}
