import { type UserSession } from "@thallesp/nestjs-better-auth";
import { ProjectsService } from "./projects.service";
import { CreateQuickTaskDto } from "./dto/task.dto";
export declare class TodoController {
    private readonly projectsService;
    constructor(projectsService: ProjectsService);
    getMyDay(session: UserSession): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        title: string;
        labels: string[];
        description: string | null;
        projectId: string;
        position: number;
        columnId: string;
        notes: string | null;
        priority: string;
        dueDate: Date | null;
        isUrgent: boolean;
        isImportant: boolean;
        myDayDate: Date | null;
        completedAt: Date | null;
        isRecurring: boolean;
        recurrenceRule: import("@prisma/client/runtime/client").JsonValue | null;
        recurrenceParentId: string | null;
    }[]>;
    getMyDaySuggestions(session: UserSession): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        title: string;
        labels: string[];
        description: string | null;
        projectId: string;
        position: number;
        columnId: string;
        notes: string | null;
        priority: string;
        dueDate: Date | null;
        isUrgent: boolean;
        isImportant: boolean;
        myDayDate: Date | null;
        completedAt: Date | null;
        isRecurring: boolean;
        recurrenceRule: import("@prisma/client/runtime/client").JsonValue | null;
        recurrenceParentId: string | null;
    }[]>;
    getEisenhowerTasks(session: UserSession): Promise<({
        project: {
            id: string;
            name: string;
            color: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        title: string;
        labels: string[];
        description: string | null;
        projectId: string;
        position: number;
        columnId: string;
        notes: string | null;
        priority: string;
        dueDate: Date | null;
        isUrgent: boolean;
        isImportant: boolean;
        myDayDate: Date | null;
        completedAt: Date | null;
        isRecurring: boolean;
        recurrenceRule: import("@prisma/client/runtime/client").JsonValue | null;
        recurrenceParentId: string | null;
    })[]>;
    createQuickTask(session: UserSession, dto: CreateQuickTaskDto): Promise<{
        project: {
            id: string;
            name: string;
            color: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        title: string;
        labels: string[];
        description: string | null;
        projectId: string;
        position: number;
        columnId: string;
        notes: string | null;
        priority: string;
        dueDate: Date | null;
        isUrgent: boolean;
        isImportant: boolean;
        myDayDate: Date | null;
        completedAt: Date | null;
        isRecurring: boolean;
        recurrenceRule: import("@prisma/client/runtime/client").JsonValue | null;
        recurrenceParentId: string | null;
    }>;
    getInboxTasks(session: UserSession): Promise<({
        project: {
            id: string;
            name: string;
            color: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        title: string;
        labels: string[];
        description: string | null;
        projectId: string;
        position: number;
        columnId: string;
        notes: string | null;
        priority: string;
        dueDate: Date | null;
        isUrgent: boolean;
        isImportant: boolean;
        myDayDate: Date | null;
        completedAt: Date | null;
        isRecurring: boolean;
        recurrenceRule: import("@prisma/client/runtime/client").JsonValue | null;
        recurrenceParentId: string | null;
    })[]>;
    getCompletedTasks(session: UserSession): Promise<({
        project: {
            id: string;
            name: string;
            color: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        title: string;
        labels: string[];
        description: string | null;
        projectId: string;
        position: number;
        columnId: string;
        notes: string | null;
        priority: string;
        dueDate: Date | null;
        isUrgent: boolean;
        isImportant: boolean;
        myDayDate: Date | null;
        completedAt: Date | null;
        isRecurring: boolean;
        recurrenceRule: import("@prisma/client/runtime/client").JsonValue | null;
        recurrenceParentId: string | null;
    })[]>;
}
//# sourceMappingURL=todo.controller.d.ts.map