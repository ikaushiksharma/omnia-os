import { type UserSession } from "@thallesp/nestjs-better-auth";
import { ProjectsService } from "./projects.service";
import { CreateProjectDto, UpdateProjectDto } from "./dto/project.dto";
import { CreateColumnDto, UpdateColumnDto, ReorderColumnsDto, CreateTaskDto, UpdateTaskDto, MoveTaskDto } from "./dto/task.dto";
export declare class ProjectsController {
    private readonly projectsService;
    constructor(projectsService: ProjectsService);
    listProjects(session: UserSession): Promise<({
        columns: {
            id: string;
            name: string;
            color: string | null;
        }[];
        _count: {
            tasks: number;
        };
    } & {
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        description: string | null;
        color: string;
    })[]>;
    createProject(session: UserSession, dto: CreateProjectDto): Promise<{
        columns: ({
            tasks: {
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
            }[];
        } & {
            id: string;
            name: string;
            createdAt: Date;
            color: string | null;
            projectId: string;
            position: number;
        })[];
    } & {
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        description: string | null;
        color: string;
    }>;
    getProject(session: UserSession, projectId: string): Promise<{
        columns: ({
            tasks: {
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
            }[];
        } & {
            id: string;
            name: string;
            createdAt: Date;
            color: string | null;
            projectId: string;
            position: number;
        })[];
    } & {
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        description: string | null;
        color: string;
    }>;
    updateProject(session: UserSession, projectId: string, dto: UpdateProjectDto): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        description: string | null;
        color: string;
    }>;
    removeProject(session: UserSession, projectId: string): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        description: string | null;
        color: string;
    }>;
    createColumn(session: UserSession, projectId: string, dto: CreateColumnDto): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        color: string | null;
        projectId: string;
        position: number;
    }>;
    reorderColumns(session: UserSession, projectId: string, dto: ReorderColumnsDto): Promise<{
        reordered: boolean;
    }>;
    updateColumn(session: UserSession, projectId: string, columnId: string, dto: UpdateColumnDto): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        color: string | null;
        projectId: string;
        position: number;
    }>;
    removeColumn(session: UserSession, projectId: string, columnId: string): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        color: string | null;
        projectId: string;
        position: number;
    }>;
    createTask(session: UserSession, projectId: string, dto: CreateTaskDto): Promise<{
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
    moveTask(session: UserSession, projectId: string, taskId: string, dto: MoveTaskDto): Promise<{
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
    updateTask(session: UserSession, projectId: string, taskId: string, dto: UpdateTaskDto): Promise<{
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
    removeTask(session: UserSession, projectId: string, taskId: string): Promise<{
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
}
//# sourceMappingURL=projects.controller.d.ts.map