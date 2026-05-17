var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var NotesService_1;
import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
let NotesService = NotesService_1 = class NotesService {
    prisma;
    logger = new Logger(NotesService_1.name);
    constructor(prisma) {
        this.prisma = prisma;
    }
    async create(dto) {
        this.logger.log(`Creating note: "${dto.title}"`);
        return this.prisma.note.create({
            data: {
                title: dto.title,
                content: dto.content,
                tags: dto.tags ?? [],
            },
        });
    }
    async findAll() {
        this.logger.log("Fetching all notes");
        return this.prisma.note.findMany({ orderBy: { updatedAt: "desc" } });
    }
    async findOne(id) {
        this.logger.log(`Fetching note id=${id}`);
        const note = await this.prisma.note.findUnique({ where: { id } });
        if (!note) {
            throw new NotFoundException(`Note #${id} not found`);
        }
        return note;
    }
    async update(id, dto) {
        this.logger.log(`Updating note id=${id}`);
        await this.findOne(id);
        return this.prisma.note.update({
            where: { id },
            data: {
                ...(dto.title !== undefined && { title: dto.title }),
                ...(dto.content !== undefined && { content: dto.content }),
                ...(dto.tags !== undefined && { tags: dto.tags }),
            },
        });
    }
    async remove(id) {
        this.logger.log(`Removing note id=${id}`);
        await this.findOne(id);
        return this.prisma.note.delete({ where: { id } });
    }
};
NotesService = NotesService_1 = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], NotesService);
export { NotesService };
//# sourceMappingURL=notes.service.js.map