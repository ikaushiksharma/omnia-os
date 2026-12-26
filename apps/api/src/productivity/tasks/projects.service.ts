import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { calculateNextOccurrence, type RecurrenceRule } from '../../common/utils/recurrence'
import { Prisma, type Task } from '../../generated/prisma/client'
import { CalendarService } from '../calendar/calendar.service'
import { CreateProjectDto, UpdateProjectDto } from './dto/project.dto'
import {
  CreateColumnDto,
  CreateTaskDto,
  MoveTaskDto,
  ReorderColumnsDto,
  UpdateColumnDto,
  UpdateTaskDto
} from './dto/task.dto'

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly calendarService: CalendarService
  ) {}

  // ── Projects ────────────────────────────────────────────────────────────────

  async findAllProjects(userId: string) {
    return this.prisma.project.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: { select: { tasks: true } },
        columns: { orderBy: { position: 'asc' }, select: { id: true, name: true, color: true } }
      }
    })
  }

  async findProject(userId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, userId },
      include: {
        columns: {
          orderBy: { position: 'asc' },
          include: {
            tasks: { orderBy: { position: 'asc' } }
          }
        }
      }
    })
    if (!project) throw new NotFoundException(`Project ${projectId} not found`)
    return project
  }

  async createProject(userId: string, dto: CreateProjectDto) {
    const project = await this.prisma.project.create({
      data: {
        userId,
        name: dto.name,
        description: dto.description,
        color: dto.color ?? '#6366f1'
      }
    })

    // Create default columns — Done is marked as isCompleted so it cannot be deleted
    await this.prisma.column.createMany({
      data: [
        { projectId: project.id, name: 'To Do', color: '#94a3b8', position: 0 },
        { projectId: project.id, name: 'In Progress', color: '#f59e0b', position: 1 },
        { projectId: project.id, name: 'Done', color: '#22c55e', position: 2, isCompleted: true }
      ]
    })

    return this.findProject(userId, project.id)
  }

  async updateProject(userId: string, projectId: string, dto: UpdateProjectDto) {
    await this.assertProjectOwner(userId, projectId)
    return this.prisma.project.update({
      where: { id: projectId },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.color !== undefined && { color: dto.color })
      }
    })
  }

  async removeProject(userId: string, projectId: string) {
    await this.assertProjectOwner(userId, projectId)
    return this.prisma.project.delete({ where: { id: projectId } })
  }

  // ── Columns ─────────────────────────────────────────────────────────────────

  async createColumn(userId: string, projectId: string, dto: CreateColumnDto) {
    await this.assertProjectOwner(userId, projectId)
    const last = await this.prisma.column.findFirst({
      where: { projectId },
      orderBy: { position: 'desc' },
      select: { position: true }
    })
    return this.prisma.column.create({
      data: {
        projectId,
        name: dto.name,
        color: dto.color,
        position: (last?.position ?? -1) + 1
      }
    })
  }

  async updateColumn(userId: string, projectId: string, columnId: string, dto: UpdateColumnDto) {
    await this.assertColumnOwner(userId, projectId, columnId)
    return this.prisma.column.update({
      where: { id: columnId },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.color !== undefined && { color: dto.color }),
        ...(dto.isCompleted !== undefined && { isCompleted: dto.isCompleted })
      }
    })
  }

  async reorderColumns(userId: string, projectId: string, dto: ReorderColumnsDto) {
    await this.assertProjectOwner(userId, projectId)
    await Promise.all(
      dto.columnIds.map((id, index) =>
        this.prisma.column.updateMany({
          where: { id, projectId },
          data: { position: index }
        })
      )
    )
    return { reordered: true }
  }

  async removeColumn(userId: string, projectId: string, columnId: string) {
    await this.assertColumnOwner(userId, projectId, columnId)
    const col = await this.prisma.column.findUnique({
      where: { id: columnId },
      select: { isCompleted: true }
    })
    if (col?.isCompleted) {
      throw new ForbiddenException(
        'The Completed column cannot be deleted. It is required to track finished tasks.'
      )
    }
    return this.prisma.column.delete({ where: { id: columnId } })
  }

  // ── Tasks ────────────────────────────────────────────────────────────────────

  async createTask(userId: string, projectId: string, dto: CreateTaskDto) {
    await this.assertColumnOwner(userId, projectId, dto.columnId)
    const last = await this.prisma.task.findFirst({
      where: { columnId: dto.columnId },
      orderBy: { position: 'desc' },
      select: { position: true }
    })
    const task = await this.prisma.task.create({
      data: {
        projectId,
        columnId: dto.columnId,
        userId,
        title: dto.title,
        description: dto.description,
        notes: dto.notes,
        priority: dto.priority ?? 'medium',
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        labels: dto.labels ?? [],
        position: (last?.position ?? -1) + 1,
        isUrgent: dto.isUrgent ?? false,
        isImportant: dto.isImportant ?? false,
        isRecurring: dto.isRecurring ?? false,
        recurrenceRule: dto.recurrenceRule
          ? (dto.recurrenceRule as unknown as Prisma.InputJsonValue)
          : undefined
      }
    })

    if (task.dueDate) {
      void this.calendarService.pushTaskToCalendar(userId, task.id, task.title, task.dueDate)
    }

    return task
  }

  async updateTask(userId: string, projectId: string, taskId: string, dto: UpdateTaskDto) {
    const previous = await this.ownedTask(userId, projectId, taskId)
    const completing = Boolean(dto.completedAt) && !previous.completedAt
    const reopening = dto.completedAt === null && previous.column.isCompleted
    // Completing moves a task to the Completed column; reopening takes it back out.
    const column =
      completing || reopening
        ? await this.prisma.column.findFirst({
            where: { projectId, isCompleted: completing },
            orderBy: { position: 'asc' },
            select: { id: true }
          })
        : null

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
          myDayDate: dto.myDayDate ? new Date(dto.myDayDate) : null
        }),
        ...(dto.completedAt !== undefined && {
          completedAt: dto.completedAt ? new Date(dto.completedAt) : null,
          columnId: column?.id
        }),
        ...(dto.isRecurring !== undefined && { isRecurring: dto.isRecurring }),
        ...(dto.recurrenceRule !== undefined && {
          recurrenceRule: dto.recurrenceRule
            ? (dto.recurrenceRule as unknown as Prisma.InputJsonValue)
            : Prisma.JsonNull
        })
      }
    })

    if (completing) await this.createNextOccurrence(task, previous.columnId)

    if (task.dueDate && (dto.dueDate !== undefined || dto.title !== undefined)) {
      void this.calendarService.pushTaskToCalendar(userId, task.id, task.title, task.dueDate)
    }

    return task
  }

  async moveTask(userId: string, projectId: string, taskId: string, dto: MoveTaskDto) {
    const previous = await this.ownedTask(userId, projectId, taskId)

    const targetColumn = await this.prisma.column.findFirst({
      where: { id: dto.columnId, projectId },
      select: { isCompleted: true }
    })
    if (!targetColumn) throw new NotFoundException(`Column ${dto.columnId} not found`)

    // Shift tasks in the target column to make room
    await this.prisma.task.updateMany({
      where: { columnId: dto.columnId, position: { gte: dto.position }, id: { not: taskId } },
      data: { position: { increment: 1 } }
    })

    const task = await this.prisma.task.update({
      where: { id: taskId },
      data: {
        columnId: dto.columnId,
        position: dto.position,
        // Reordering inside the Completed column keeps the original completion time.
        completedAt: targetColumn.isCompleted ? (previous.completedAt ?? new Date()) : null
      }
    })

    if (task.completedAt && !previous.completedAt) {
      await this.createNextOccurrence(task, previous.columnId)
    }

    return task
  }

  async removeTask(userId: string, projectId: string, taskId: string) {
    await this.ownedTask(userId, projectId, taskId)
    return this.prisma.task.delete({ where: { id: taskId } })
  }

  // ── Calendar ─────────────────────────────────────────────────────────────────

  /**
   * Returns all non-completed tasks with a due date for the user,
   * enriched with project and column name for calendar rendering.
   * Excludes the hidden __inbox__ project.
   */
  async getCalendarTasks(userId: string) {
    return this.prisma.task.findMany({
      where: {
        userId,
        dueDate: { not: null },
        completedAt: null,
        project: { name: { not: '__inbox__' } }
      },
      orderBy: { dueDate: 'asc' },
      include: {
        project: { select: { id: true, name: true, color: true } },
        column: { select: { name: true } }
      }
    })
  }

  // ── Backlog ──────────────────────────────────────────────────────────────────

  async getBacklogTasks(userId: string) {
    return this.prisma.task.findMany({
      where: {
        userId,
        completedAt: null,
        project: { name: { not: '__inbox__' } }
      },
      orderBy: { updatedAt: 'desc' },
      include: {
        project: { select: { id: true, name: true, color: true } }
      }
    })
  }

  // ── Inbox (personal tasks not tied to a user-visible project) ────────────────

  /** Finds the hidden Inbox project for a user, creating it if it doesn't exist. */
  private async getOrCreateInbox(userId: string) {
    const existing = await this.prisma.project.findFirst({
      where: { userId, name: '__inbox__' },
      include: { columns: { orderBy: { position: 'asc' }, take: 1 } }
    })
    if (existing) return existing

    const project = await this.prisma.project.create({
      data: { userId, name: '__inbox__', color: '#6366f1' }
    })
    const column = await this.prisma.column.create({
      data: { projectId: project.id, name: 'Tasks', position: 0 }
    })
    return { ...project, columns: [{ ...column, tasks: [] }] }
  }

  async createQuickTask(
    userId: string,
    dto: { title: string; dueDate?: string; isUrgent?: boolean; isImportant?: boolean }
  ) {
    const inbox = await this.getOrCreateInbox(userId)
    const column = inbox.columns[0]
    if (!column) throw new Error('Inbox has no column')

    const last = await this.prisma.task.findFirst({
      where: { columnId: column.id },
      orderBy: { position: 'desc' },
      select: { position: true }
    })

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    return this.prisma.task.create({
      data: {
        projectId: inbox.id,
        columnId: column.id,
        userId,
        title: dto.title,
        priority: 'medium',
        labels: [],
        position: (last?.position ?? -1) + 1,
        // Automatically commit to My Day
        myDayDate: today,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        isUrgent: dto.isUrgent ?? false,
        isImportant: dto.isImportant ?? false
      },
      include: {
        project: { select: { id: true, name: true, color: true } }
      }
    })
  }

  async getInboxTasks(userId: string) {
    const inbox = await this.prisma.project.findFirst({
      where: { userId, name: '__inbox__' },
      select: { id: true }
    })
    if (!inbox) return []

    return this.prisma.task.findMany({
      where: { projectId: inbox.id, completedAt: null },
      orderBy: { createdAt: 'desc' },
      include: {
        project: { select: { id: true, name: true, color: true } }
      }
    })
  }

  // ── My Day ───────────────────────────────────────────────────────────────────

  async getMyDayTasks(userId: string) {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(today.getDate() + 1)

    return this.prisma.task.findMany({
      where: {
        userId,
        myDayDate: { gte: today, lt: tomorrow },
        completedAt: null
      },
      orderBy: { myDayDate: 'asc' },
      include: {
        project: { select: { id: true, name: true, color: true } }
      }
    })
  }

  async getMyDaySuggestions(userId: string) {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(today.getDate() + 1)

    return this.prisma.task.findMany({
      where: {
        userId,
        completedAt: null,
        myDayDate: null,
        dueDate: { gte: today, lt: tomorrow }
      },
      orderBy: { dueDate: 'asc' },
      include: {
        project: { select: { id: true, name: true, color: true } }
      }
    })
  }

  // ── Eisenhower ───────────────────────────────────────────────────────────────

  async getEisenhowerTasks(userId: string) {
    return this.prisma.task.findMany({
      where: {
        userId,
        completedAt: null
      },
      orderBy: { updatedAt: 'desc' },
      include: {
        project: { select: { id: true, name: true, color: true } }
      }
    })
  }

  async getRecentlyCompletedTasks(userId: string) {
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    return this.prisma.task.findMany({
      where: {
        userId,
        completedAt: { not: null, gte: sevenDaysAgo }
      },
      orderBy: { completedAt: 'desc' },
      take: 50,
      include: {
        project: { select: { id: true, name: true, color: true } }
      }
    })
  }

  // ── Helpers ──────────────────────────────────────────────────────────────────

  private async assertProjectOwner(userId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId },
      select: { userId: true }
    })
    if (!project) throw new NotFoundException(`Project ${projectId} not found`)
    if (project.userId !== userId) throw new ForbiddenException()
  }

  private async assertColumnOwner(userId: string, projectId: string, columnId: string) {
    await this.assertProjectOwner(userId, projectId)
    const col = await this.prisma.column.findFirst({
      where: { id: columnId, projectId },
      select: { id: true }
    })
    if (!col) throw new NotFoundException(`Column ${columnId} not found`)
  }

  private async ownedTask(userId: string, projectId: string, taskId: string) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, projectId },
      select: {
        userId: true,
        columnId: true,
        completedAt: true,
        column: { select: { isCompleted: true } }
      }
    })
    if (!task) throw new NotFoundException(`Task ${taskId} not found`)
    if (task.userId !== userId) throw new ForbiddenException()
    return task
  }

  /** Completing any task of a recurring series opens the next one, in the column it was in. */
  private async createNextOccurrence(task: Task, columnId: string) {
    if (!task.isRecurring || !task.recurrenceRule) return

    const seriesId = task.recurrenceParentId ?? task.id
    // Reopening a task and completing it again must not start a second copy of the series.
    const open = await this.prisma.task.findFirst({
      where: {
        id: { not: task.id },
        completedAt: null,
        OR: [{ id: seriesId }, { recurrenceParentId: seriesId }]
      },
      select: { id: true }
    })
    if (open) return

    const last = await this.prisma.task.findFirst({
      where: { columnId },
      orderBy: { position: 'desc' },
      select: { position: true }
    })
    await this.prisma.task.create({
      data: {
        projectId: task.projectId,
        columnId,
        userId: task.userId,
        title: task.title,
        description: task.description,
        notes: task.notes,
        priority: task.priority,
        dueDate: calculateNextOccurrence(
          task.dueDate ?? task.completedAt ?? new Date(),
          task.recurrenceRule as unknown as RecurrenceRule
        ),
        labels: task.labels,
        position: (last?.position ?? -1) + 1,
        isUrgent: task.isUrgent,
        isImportant: task.isImportant,
        isRecurring: true,
        recurrenceRule: task.recurrenceRule,
        recurrenceParentId: seriesId
      }
    })
  }
}
