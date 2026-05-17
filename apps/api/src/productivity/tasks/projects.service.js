var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable, NotFoundException, ForbiddenException } from "@nestjs/common";
import { Prisma } from "../../../prisma/lib/prisma";
import { PrismaService } from "../../prisma/prisma.service";
import { calculateNextOccurrence } from "../../common/utils/recurrence";
let ProjectsService = class ProjectsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async findAllProjects(userId) {
        return this.prisma.project.findMany({
            where: { userId },
            orderBy: { updatedAt: "desc" },
            include: {
                _count: { select: { tasks: true } },
                columns: { orderBy: { position: "asc" }, select: { id: true, name: true, color: true } },
            },
        });
    }
    async findProject(userId, projectId) {
        const project = await this.prisma.project.findFirst({
            where: { id: projectId, userId },
            include: {
                columns: {
                    orderBy: { position: "asc" },
                    include: {
                        tasks: { orderBy: { position: "asc" } },
                    },
                },
            },
        });
        if (!project)
            throw new NotFoundException(`Project ${projectId} not found`);
        return project;
    }
    async createProject(userId, dto) {
        const project = await this.prisma.project.create({
            data: {
                userId,
                name: dto.name,
                description: dto.description,
                color: dto.color ?? "#6366f1",
            },
        });
        await this.prisma.column.createMany({
            data: [
                { projectId: project.id, name: "To Do", color: "#94a3b8", position: 0 },
                { projectId: project.id, name: "In Progress", color: "#f59e0b", position: 1 },
                { projectId: project.id, name: "Done", color: "#22c55e", position: 2 },
            ],
        });
        return this.findProject(userId, project.id);
    }
    async updateProject(userId, projectId, dto) {
        await this.assertProjectOwner(userId, projectId);
        return this.prisma.project.update({
            where: { id: projectId },
            data: {
                ...(dto.name !== undefined && { name: dto.name }),
                ...(dto.description !== undefined && { description: dto.description }),
                ...(dto.color !== undefined && { color: dto.color }),
            },
        });
    }
    async removeProject(userId, projectId) {
        await this.assertProjectOwner(userId, projectId);
        return this.prisma.project.delete({ where: { id: projectId } });
    }
    async createColumn(userId, projectId, dto) {
        await this.assertProjectOwner(userId, projectId);
        const last = await this.prisma.column.findFirst({
            where: { projectId },
            orderBy: { position: "desc" },
            select: { position: true },
        });
        return this.prisma.column.create({
            data: {
                projectId,
                name: dto.name,
                color: dto.color,
                position: (last?.position ?? -1) + 1,
            },
        });
    }
    async updateColumn(userId, projectId, columnId, dto) {
        await this.assertColumnOwner(userId, projectId, columnId);
        return this.prisma.column.update({
            where: { id: columnId },
            data: {
                ...(dto.name !== undefined && { name: dto.name }),
                ...(dto.color !== undefined && { color: dto.color }),
            },
        });
    }
    async reorderColumns(userId, projectId, dto) {
        await this.assertProjectOwner(userId, projectId);
        await Promise.all(dto.columnIds.map((id, index) => this.prisma.column.updateMany({
            where: { id, projectId },
            data: { position: index },
        })));
        return { reordered: true };
    }
    async removeColumn(userId, projectId, columnId) {
        await this.assertColumnOwner(userId, projectId, columnId);
        return this.prisma.column.delete({ where: { id: columnId } });
    }
    async createTask(userId, projectId, dto) {
        await this.assertProjectOwner(userId, projectId);
        const last = await this.prisma.task.findFirst({
            where: { columnId: dto.columnId },
            orderBy: { position: "desc" },
            select: { position: true },
        });
        return this.prisma.task.create({
            data: {
                projectId,
                columnId: dto.columnId,
                userId,
                title: dto.title,
                description: dto.description,
                notes: dto.notes,
                priority: dto.priority ?? "medium",
                dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
                labels: dto.labels ?? [],
                position: (last?.position ?? -1) + 1,
                isUrgent: dto.isUrgent ?? false,
                isImportant: dto.isImportant ?? false,
                isRecurring: dto.isRecurring ?? false,
                recurrenceRule: dto.recurrenceRule
                    ? dto.recurrenceRule
                    : undefined,
            },
        });
    }
    async updateTask(userId, projectId, taskId, dto) {
        await this.assertTaskOwner(userId, projectId, taskId);
        const task = await this.prisma.task.update({
            where: { id: taskId },
            data: {
                ...(dto.title !== undefined && { title: dto.title }),
                ...(dto.description !== undefined && { description: dto.description }),
                ...(dto.notes !== undefined && { notes: dto.notes }),
                ...(dto.priority !== undefined && { priority: dto.priority }),
                ...(dto.dueDate !== undefined && { dueDate: dto.dueDate ? new Date(dto.dueDate) : null }),
                ...(dto.labels !== undefined && { labels: dto.labels }),
                ...(dto.isUrgent !== undefined && { isUrgent: dto.isUrgent }),
                ...(dto.isImportant !== undefined && { isImportant: dto.isImportant }),
                ...(dto.myDayDate !== undefined && {
                    myDayDate: dto.myDayDate ? new Date(dto.myDayDate) : null,
                }),
                ...(dto.completedAt !== undefined && {
                    completedAt: dto.completedAt ? new Date(dto.completedAt) : null,
                }),
                ...(dto.isRecurring !== undefined && { isRecurring: dto.isRecurring }),
                ...(dto.recurrenceRule !== undefined && {
                    recurrenceRule: dto.recurrenceRule
                        ? dto.recurrenceRule
                        : Prisma.JsonNull,
                }),
            },
        });
        if (dto.completedAt && task.isRecurring && !task.recurrenceParentId && task.recurrenceRule) {
            const rule = task.recurrenceRule;
            const completedDate = new Date(dto.completedAt);
            const nextDue = calculateNextOccurrence(task.dueDate ?? completedDate, rule);
            const last = await this.prisma.task.findFirst({
                where: { columnId: task.columnId },
                orderBy: { position: "desc" },
                select: { position: true },
            });
            await this.prisma.task.create({
                data: {
                    projectId: task.projectId,
                    columnId: task.columnId,
                    userId: task.userId,
                    title: task.title,
                    description: task.description,
                    notes: task.notes,
                    priority: task.priority,
                    dueDate: nextDue,
                    labels: task.labels,
                    position: (last?.position ?? -1) + 1,
                    isUrgent: task.isUrgent,
                    isImportant: task.isImportant,
                    isRecurring: true,
                    recurrenceRule: task.recurrenceRule ?? undefined,
                    recurrenceParentId: task.id,
                },
            });
        }
        return task;
    }
    async moveTask(userId, projectId, taskId, dto) {
        await this.assertTaskOwner(userId, projectId, taskId);
        await this.prisma.task.updateMany({
            where: { columnId: dto.columnId, position: { gte: dto.position }, id: { not: taskId } },
            data: { position: { increment: 1 } },
        });
        return this.prisma.task.update({
            where: { id: taskId },
            data: { columnId: dto.columnId, position: dto.position },
        });
    }
    async removeTask(userId, projectId, taskId) {
        await this.assertTaskOwner(userId, projectId, taskId);
        return this.prisma.task.delete({ where: { id: taskId } });
    }
    async getOrCreateInbox(userId) {
        const existing = await this.prisma.project.findFirst({
            where: { userId, name: "__inbox__" },
            include: { columns: { orderBy: { position: "asc" }, take: 1 } },
        });
        if (existing)
            return existing;
        const project = await this.prisma.project.create({
            data: { userId, name: "__inbox__", color: "#6366f1" },
        });
        const column = await this.prisma.column.create({
            data: { projectId: project.id, name: "Tasks", position: 0 },
        });
        return { ...project, columns: [{ ...column, tasks: [] }] };
    }
    async createQuickTask(userId, dto) {
        const inbox = await this.getOrCreateInbox(userId);
        const column = inbox.columns[0];
        if (!column)
            throw new Error("Inbox has no column");
        const last = await this.prisma.task.findFirst({
            where: { columnId: column.id },
            orderBy: { position: "desc" },
            select: { position: true },
        });
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return this.prisma.task.create({
            data: {
                projectId: inbox.id,
                columnId: column.id,
                userId,
                title: dto.title,
                priority: "medium",
                labels: [],
                position: (last?.position ?? -1) + 1,
                myDayDate: today,
                dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
                isUrgent: dto.isUrgent ?? false,
                isImportant: dto.isImportant ?? false,
            },
            include: {
                project: { select: { id: true, name: true, color: true } },
            },
        });
    }
    async getInboxTasks(userId) {
        const inbox = await this.prisma.project.findFirst({
            where: { userId, name: "__inbox__" },
            select: { id: true },
        });
        if (!inbox)
            return [];
        return this.prisma.task.findMany({
            where: { projectId: inbox.id, completedAt: null },
            orderBy: { createdAt: "desc" },
            include: {
                project: { select: { id: true, name: true, color: true } },
            },
        });
    }
    async getMyDayTasks(userId) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);
        return this.prisma.task.findMany({
            where: {
                userId,
                myDayDate: { gte: today, lt: tomorrow },
                completedAt: null,
            },
            orderBy: { myDayDate: "asc" },
        });
    }
    async getMyDaySuggestions(userId) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);
        return this.prisma.task.findMany({
            where: {
                userId,
                completedAt: null,
                myDayDate: null,
                dueDate: { gte: today, lt: tomorrow },
            },
            orderBy: { dueDate: "asc" },
        });
    }
    async getEisenhowerTasks(userId) {
        return this.prisma.task.findMany({
            where: {
                userId,
                completedAt: null,
            },
            orderBy: { updatedAt: "desc" },
            include: {
                project: { select: { id: true, name: true, color: true } },
            },
        });
    }
    async getRecentlyCompletedTasks(userId) {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        return this.prisma.task.findMany({
            where: {
                userId,
                completedAt: { not: null, gte: sevenDaysAgo },
            },
            orderBy: { completedAt: "desc" },
            take: 50,
            include: {
                project: { select: { id: true, name: true, color: true } },
            },
        });
    }
    async assertProjectOwner(userId, projectId) {
        const project = await this.prisma.project.findFirst({
            where: { id: projectId },
            select: { userId: true },
        });
        if (!project)
            throw new NotFoundException(`Project ${projectId} not found`);
        if (project.userId !== userId)
            throw new ForbiddenException();
    }
    async assertColumnOwner(userId, projectId, columnId) {
        await this.assertProjectOwner(userId, projectId);
        const col = await this.prisma.column.findFirst({
            where: { id: columnId, projectId },
            select: { id: true },
        });
        if (!col)
            throw new NotFoundException(`Column ${columnId} not found`);
    }
    async assertTaskOwner(userId, projectId, taskId) {
        const task = await this.prisma.task.findFirst({
            where: { id: taskId, projectId },
            select: { userId: true },
        });
        if (!task)
            throw new NotFoundException(`Task ${taskId} not found`);
        if (task.userId !== userId)
            throw new ForbiddenException();
    }
};
ProjectsService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], ProjectsService);
export { ProjectsService };
//# sourceMappingURL=projects.service.js.map