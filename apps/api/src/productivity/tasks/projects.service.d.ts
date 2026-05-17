import { PrismaService } from "../../prisma/prisma.service";
import { CreateProjectDto, UpdateProjectDto } from "./dto/project.dto";
import { CreateColumnDto, UpdateColumnDto, ReorderColumnsDto, CreateTaskDto, UpdateTaskDto, MoveTaskDto } from "./dto/task.dto";
export declare class ProjectsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    findAllProjects(userId: string): Promise<({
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
    findProject(userId: string, projectId: string): Promise<{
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
    createProject(userId: string, dto: CreateProjectDto): Promise<{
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
    updateProject(userId: string, projectId: string, dto: UpdateProjectDto): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        description: string | null;
        color: string;
    }>;
    removeProject(userId: string, projectId: string): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        description: string | null;
        color: string;
    }>;
    createColumn(userId: string, projectId: string, dto: CreateColumnDto): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        color: string | null;
        projectId: string;
        position: number;
    }>;
    updateColumn(userId: string, projectId: string, columnId: string, dto: UpdateColumnDto): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        color: string | null;
        projectId: string;
        position: number;
    }>;
    reorderColumns(userId: string, projectId: string, dto: ReorderColumnsDto): Promise<{
        reordered: boolean;
    }>;
    removeColumn(userId: string, projectId: string, columnId: string): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        color: string | null;
        projectId: string;
        position: number;
    }>;
    createTask(userId: string, projectId: string, dto: CreateTaskDto): Promise<{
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
    updateTask(userId: string, projectId: string, taskId: string, dto: UpdateTaskDto): Promise<{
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
    moveTask(userId: string, projectId: string, taskId: string, dto: MoveTaskDto): Promise<{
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
    removeTask(userId: string, projectId: string, taskId: string): Promise<{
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
    private getOrCreateInbox;
    createQuickTask(userId: string, dto: {
        title: string;
        dueDate?: string;
        isUrgent?: boolean;
        isImportant?: boolean;
    }): Promise<{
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
    getInboxTasks(userId: string): Promise<({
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
    getMyDayTasks(userId: string): Promise<{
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
    getMyDaySuggestions(userId: string): Promise<{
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
    getEisenhowerTasks(userId: string): Promise<({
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
    getRecentlyCompletedTasks(userId: string): Promise<({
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
    private assertProjectOwner;
    private assertColumnOwner;
    private assertTaskOwner;
}
//# sourceMappingURL=projects.service.d.ts.map