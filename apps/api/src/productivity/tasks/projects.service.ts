import { Injectable, NotFoundException, ForbiddenException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateProjectDto, UpdateProjectDto } from "./dto/project.dto";
import {
  CreateColumnDto,
  UpdateColumnDto,
  ReorderColumnsDto,
  CreateTaskDto,
  UpdateTaskDto,
  MoveTaskDto,
} from "./dto/task.dto";

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Projects ────────────────────────────────────────────────────────────────

  async findAllProjects(userId: string) {
    return this.prisma.project.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      include: {
        _count: { select: { tasks: true } },
        columns: { orderBy: { position: "asc" }, select: { id: true, name: true, color: true } },
      },
    });
  }

  async findProject(userId: string, projectId: string) {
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
    if (!project) throw new NotFoundException(`Project ${projectId} not found`);
    return project;
  }

  async createProject(userId: string, dto: CreateProjectDto) {
    const project = await this.prisma.project.create({
      data: {
        userId,
        name: dto.name,
        description: dto.description,
        color: dto.color ?? "#6366f1",
      },
    });

    // Create default columns
    await this.prisma.column.createMany({
      data: [
        { projectId: project.id, name: "To Do", color: "#94a3b8", position: 0 },
        { projectId: project.id, name: "In Progress", color: "#f59e0b", position: 1 },
        { projectId: project.id, name: "Done", color: "#22c55e", position: 2 },
      ],
    });

    return this.findProject(userId, project.id);
  }

  async updateProject(userId: string, projectId: string, dto: UpdateProjectDto) {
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

  async removeProject(userId: string, projectId: string) {
    await this.assertProjectOwner(userId, projectId);
    return this.prisma.project.delete({ where: { id: projectId } });
  }

  // ── Columns ─────────────────────────────────────────────────────────────────

  async createColumn(userId: string, projectId: string, dto: CreateColumnDto) {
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

  async updateColumn(userId: string, projectId: string, columnId: string, dto: UpdateColumnDto) {
    await this.assertColumnOwner(userId, projectId, columnId);
    return this.prisma.column.update({
      where: { id: columnId },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.color !== undefined && { color: dto.color }),
      },
    });
  }

  async reorderColumns(userId: string, projectId: string, dto: ReorderColumnsDto) {
    await this.assertProjectOwner(userId, projectId);
    await Promise.all(
      dto.columnIds.map((id, index) =>
        this.prisma.column.updateMany({
          where: { id, projectId },
          data: { position: index },
        }),
      ),
    );
    return { reordered: true };
  }

  async removeColumn(userId: string, projectId: string, columnId: string) {
    await this.assertColumnOwner(userId, projectId, columnId);
    return this.prisma.column.delete({ where: { id: columnId } });
  }

  // ── Tasks ────────────────────────────────────────────────────────────────────

  async createTask(userId: string, projectId: string, dto: CreateTaskDto) {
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
      },
    });
  }

  async updateTask(userId: string, projectId: string, taskId: string, dto: UpdateTaskDto) {
    await this.assertTaskOwner(userId, projectId, taskId);
    return this.prisma.task.update({
      where: { id: taskId },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.notes !== undefined && { notes: dto.notes }),
        ...(dto.priority !== undefined && { priority: dto.priority }),
        ...(dto.dueDate !== undefined && { dueDate: dto.dueDate ? new Date(dto.dueDate) : null }),
        ...(dto.labels !== undefined && { labels: dto.labels }),
      },
    });
  }

  async moveTask(userId: string, projectId: string, taskId: string, dto: MoveTaskDto) {
    await this.assertTaskOwner(userId, projectId, taskId);

    // Shift tasks in the target column to make room
    await this.prisma.task.updateMany({
      where: { columnId: dto.columnId, position: { gte: dto.position }, id: { not: taskId } },
      data: { position: { increment: 1 } },
    });

    return this.prisma.task.update({
      where: { id: taskId },
      data: { columnId: dto.columnId, position: dto.position },
    });
  }

  async removeTask(userId: string, projectId: string, taskId: string) {
    await this.assertTaskOwner(userId, projectId, taskId);
    return this.prisma.task.delete({ where: { id: taskId } });
  }

  // ── Helpers ──────────────────────────────────────────────────────────────────

  private async assertProjectOwner(userId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId },
      select: { userId: true },
    });
    if (!project) throw new NotFoundException(`Project ${projectId} not found`);
    if (project.userId !== userId) throw new ForbiddenException();
  }

  private async assertColumnOwner(userId: string, projectId: string, columnId: string) {
    await this.assertProjectOwner(userId, projectId);
    const col = await this.prisma.column.findFirst({
      where: { id: columnId, projectId },
      select: { id: true },
    });
    if (!col) throw new NotFoundException(`Column ${columnId} not found`);
  }

  private async assertTaskOwner(userId: string, projectId: string, taskId: string) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, projectId },
      select: { userId: true },
    });
    if (!task) throw new NotFoundException(`Task ${taskId} not found`);
    if (task.userId !== userId) throw new ForbiddenException();
  }
}
