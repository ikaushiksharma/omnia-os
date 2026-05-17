import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../common/prisma/prisma.service";
import { CreateNoteDto } from "./dto/create-note.dto";
import { UpdateNoteDto } from "./dto/update-note.dto";
import { Note } from "../../generated/prisma/client";
@Injectable()
export class NotesService {
  private readonly logger = new Logger(NotesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateNoteDto): Promise<Note> {
    this.logger.log(`Creating note: "${dto.title}"`);
    return this.prisma.note.create({
      data: {
        title: dto.title,
        content: dto.content,
        tags: dto.tags ?? [],
      },
    });
  }

  async findAll(): Promise<Note[]> {
    this.logger.log("Fetching all notes");
    return this.prisma.note.findMany({ orderBy: { updatedAt: "desc" } });
  }

  async findOne(id: number): Promise<Note> {
    this.logger.log(`Fetching note id=${id}`);
    const note = await this.prisma.note.findUnique({ where: { id } });
    if (!note) {
      throw new NotFoundException(`Note #${id} not found`);
    }
    return note;
  }

  async update(id: number, dto: UpdateNoteDto): Promise<Note> {
    this.logger.log(`Updating note id=${id}`);
    await this.findOne(id); // throws NotFoundException if missing
    return this.prisma.note.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.content !== undefined && { content: dto.content }),
        ...(dto.tags !== undefined && { tags: dto.tags }),
      },
    });
  }

  async remove(id: number): Promise<Note> {
    this.logger.log(`Removing note id=${id}`);
    await this.findOne(id); // throws NotFoundException if missing
    return this.prisma.note.delete({ where: { id } });
  }
}
