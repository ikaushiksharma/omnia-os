import { NotesService } from "./notes.service";
import { CreateNoteDto } from "./dto/create-note.dto";
import { UpdateNoteDto } from "./dto/update-note.dto";
export declare class NotesController {
    private readonly notesService;
    constructor(notesService: NotesService);
    create(createNoteDto: CreateNoteDto): Promise<{
        id: number;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        content: import("@prisma/client/runtime/client").JsonValue;
        tags: string[];
    }>;
    findAll(): Promise<{
        id: number;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        content: import("@prisma/client/runtime/client").JsonValue;
        tags: string[];
    }[]>;
    findOne(id: string): Promise<{
        id: number;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        content: import("@prisma/client/runtime/client").JsonValue;
        tags: string[];
    }>;
    update(id: string, updateNoteDto: UpdateNoteDto): Promise<{
        id: number;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        content: import("@prisma/client/runtime/client").JsonValue;
        tags: string[];
    }>;
    remove(id: string): Promise<{
        id: number;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        content: import("@prisma/client/runtime/client").JsonValue;
        tags: string[];
    }>;
}
//# sourceMappingURL=notes.controller.d.ts.map