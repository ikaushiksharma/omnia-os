import type { Note } from "../../../prisma/lib/prisma";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateNoteDto } from "./dto/create-note.dto";
import { UpdateNoteDto } from "./dto/update-note.dto";
export declare class NotesService {
    private readonly prisma;
    private readonly logger;
    constructor(prisma: PrismaService);
    create(dto: CreateNoteDto): Promise<Note>;
    findAll(): Promise<Note[]>;
    findOne(id: number): Promise<Note>;
    update(id: number, dto: UpdateNoteDto): Promise<Note>;
    remove(id: number): Promise<Note>;
}
//# sourceMappingURL=notes.service.d.ts.map