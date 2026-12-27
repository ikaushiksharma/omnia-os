import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { ClockService } from '../../common/clock/clock.service'
import { PrismaService } from '../../common/prisma/prisma.service'
import { calculateNextOccurrence, type RecurrenceRule } from '../../common/utils/recurrence'
import { Prisma, type Task } from '../../generated/prisma/client'
import { CalendarService } from '../calendar/calendar.service'
import { CreateProjectDto, UpdateProjectDto } from './dto/project.dto'
import {
  CreateColumnDto,
  CreateQuickTaskDto,
  CreateTaskDto,
  MoveTaskDto,
  ReorderColumnsDto,
  SubtaskDto,
  UpdateColumnDto,
  UpdateTaskDto
} from './dto/task.dto'

const PROJECT_SUMMARY = { id: true, name: true, color: true, isInbox: true } as const

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly calendarService: CalendarService,
    private readonly clock: ClockService
  ) {}

  // ── Projects ────────────────────────────────────────────────────────────────

  async findAllProjects(userId: string) {
    return this.prisma.project.findMany({
      where: { userId, isInbox: false },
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
    // Checked in the query, so the inbox and every personal task in it can't be deleted.
    const { count } = await this.prisma.project.deleteMany({
      where: { id: projectId, isInbox: false }
    })
    if (count === 0) throw new ForbiddenException('Personal tasks live here, so it stays.')
    return { deleted: true }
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
    const task = await this.prisma.$transaction(async (tx) => {
      const previous = await this.ownedTask(userId, projectId, taskId, tx)
      const completing = Boolean(dto.completedAt) && !previous.completedAt
      const reopening = dto.completedAt === null && previous.column.isCompleted
      // Completing moves a task to the Completed column; reopening takes it back out.
      let column =
        completing || reopening
          ? await tx.column.findFirst({
              where: { projectId, isCompleted: completing },
              orderBy: { position: 'asc' },
              select: { id: true }
            })
          : null

      const moving = dto.projectId !== undefined && dto.projectId !== projectId
      if (moving) {
        await this.assertProjectOwner(userId, dto.projectId!, tx)
        column = await tx.column.findFirst({
          where: { projectId: dto.projectId, isCompleted: false },
          orderBy: { position: 'asc' },
          select: { id: true }
        })
        if (!column) throw new NotFoundException('That project has no open column')
      }

      const task = await tx.task.update({
        where: { id: taskId },
        data: {
          ...(moving && { projectId: dto.projectId, columnId: column!.id, completedAt: null }),
          ...(dto.dueTime !== undefined && { dueTime: dto.dueTime }),
          ...(dto.subtasks !== undefined && {
            subtasks: dto.subtasks as unknown as Prisma.InputJsonValue
          }),
          ...(dto.title !== undefined && { title: dto.title }),
          ...(dto.description !== undefined && { description: dto.description }),
          ...(dto.notes !== undefined && { notes: dto.notes }),
          ...(dto.priority !== undefined && { priority: dto.priority }),
          ...(dto.dueDate !== undefined && {
            dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
            // A time means nothing without its day.
            ...(!dto.dueDate && { dueTime: null })
          }),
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

      if (completing)
        await this.createNextOccurrence(tx, task, moving ? column!.id : previous.columnId)

      return task
    })

    if (task.dueDate && (dto.dueDate !== undefined || dto.title !== undefined)) {
      void this.calendarService.pushTaskToCalendar(userId, task.id, task.title, task.dueDate)
    }

    return task
  }

  async moveTask(userId: string, projectId: string, taskId: string, dto: MoveTaskDto) {
    return this.prisma.$transaction(async (tx) => {
      const previous = await this.ownedTask(userId, projectId, taskId, tx)

      const targetColumn = await tx.column.findFirst({
        where: { id: dto.columnId, projectId },
        select: { isCompleted: true }
      })
      if (!targetColumn) throw new NotFoundException(`Column ${dto.columnId} not found`)

      // Shift tasks in the target column to make room
      await tx.task.updateMany({
        where: { columnId: dto.columnId, position: { gte: dto.position }, id: { not: taskId } },
        data: { position: { increment: 1 } }
      })

      const task = await tx.task.update({
        where: { id: taskId },
        data: {
          columnId: dto.columnId,
          position: dto.position,
          // Reordering inside the Completed column keeps the original completion time.
          completedAt: targetColumn.isCompleted ? (previous.completedAt ?? new Date()) : null
        }
      })

      if (task.completedAt && !previous.completedAt) {
        await this.createNextOccurrence(tx, task, previous.columnId)
      }

      return task
    })
  }

  async removeTask(userId: string, projectId: string, taskId: string) {
    await this.ownedTask(userId, projectId, taskId)
    return this.prisma.task.delete({ where: { id: taskId } })
  }

  /**
   * Every open task, with its project and column. Views (My Day, matrix, calendar, backlog) are
   * worked out in the browser, which knows the user's date.
   */
  async getOpenTasks(userId: string) {
    return this.prisma.task.findMany({
      where: { userId, completedAt: null },
      orderBy: { createdAt: 'desc' },
      include: {
        project: { select: PROJECT_SUMMARY },
        column: { select: { name: true } }
      }
    })
  }

  // ── Inbox (personal tasks not tied to a user-visible project) ────────────────

  /** Finds the hidden Inbox project for a user, creating it if it doesn't exist. */
  private async getOrCreateInbox(userId: string) {
    const existing = await this.prisma.project.findFirst({
      where: { userId, isInbox: true },
      include: { columns: { orderBy: { position: 'asc' }, take: 1 } }
    })
    if (existing) return existing

    const project = await this.prisma.project.create({
      data: { userId, name: 'Personal', isInbox: true }
    })
    const column = await this.prisma.column.create({
      data: { projectId: project.id, name: 'Tasks', position: 0 }
    })
    return { ...project, columns: [{ ...column, tasks: [] }] }
  }

  async createQuickTask(userId: string, dto: CreateQuickTaskDto) {
    const inbox = await this.getOrCreateInbox(userId)
    const column = inbox.columns[0]
    if (!column) throw new Error('Inbox has no column')

    const last = await this.prisma.task.findFirst({
      where: { columnId: column.id },
      orderBy: { position: 'desc' },
      select: { position: true }
    })

    const task = await this.prisma.task.create({
      data: {
        projectId: inbox.id,
        columnId: column.id,
        userId,
        title: dto.title,
        priority: dto.priority ?? 'medium',
        dueTime: dto.dueTime,
        labels: dto.labels ?? [],
        position: (last?.position ?? -1) + 1,
        myDayDate: dto.myDayDate ? new Date(dto.myDayDate) : undefined,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        isUrgent: dto.isUrgent ?? false,
        isImportant: dto.isImportant ?? false
      },
      include: {
        project: { select: PROJECT_SUMMARY },
        column: { select: { name: true } }
      }
    })
    if (task.dueDate) {
      void this.calendarService.pushTaskToCalendar(userId, task.id, task.title, task.dueDate)
    }
    return task
  }

  /** Saves the order of My Day: a task's place in the list becomes its `dayOrder`. */
  async orderMyDay(userId: string, taskIds: string[]) {
    await this.prisma.$transaction(
      taskIds.map((id, dayOrder) =>
        this.prisma.task.updateMany({ where: { id, userId }, data: { dayOrder } })
      )
    )
    return { ordered: true }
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
        project: { select: PROJECT_SUMMARY },
        column: { select: { name: true } }
      }
    })
  }

  // ── Helpers ──────────────────────────────────────────────────────────────────

  private async assertProjectOwner(
    userId: string,
    projectId: string,
    db: Prisma.TransactionClient = this.prisma
  ) {
    const project = await db.project.findFirst({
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

  private async ownedTask(
    userId: string,
    projectId: string,
    taskId: string,
    tx?: Prisma.TransactionClient
  ) {
    // Serialize edits and board moves for the whole series before reading completion state.
    if (tx) {
      await tx.$queryRaw`SELECT id FROM task WHERE id = (
        SELECT COALESCE("recurrenceParentId", id) FROM task
        WHERE id = ${taskId} AND "projectId" = ${projectId} AND "userId" = ${userId}
      ) FOR UPDATE`
    }
    const task = await (tx ?? this.prisma).task.findFirst({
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
  private async createNextOccurrence(tx: Prisma.TransactionClient, task: Task, columnId: string) {
    if (!task.isRecurring || !task.recurrenceRule) return

    const seriesId = task.recurrenceParentId ?? task.id
    // Reopening a task and completing it again must not start a second copy of the series.
    const open = await tx.task.findFirst({
      where: {
        id: { not: task.id },
        completedAt: null,
        OR: [{ id: seriesId }, { recurrenceParentId: seriesId }]
      },
      select: { id: true }
    })
    if (open) return

    const last = await tx.task.findFirst({
      where: { columnId },
      orderBy: { position: 'desc' },
      select: { position: true }
    })
    await tx.task.create({
      data: {
        projectId: task.projectId,
        columnId,
        userId: task.userId,
        title: task.title,
        description: task.description,
        notes: task.notes,
        priority: task.priority,
        dueDate: calculateNextOccurrence(
          task.dueDate ?? new Date(await this.clock.todayOf(task.userId, tx)),
          task.recurrenceRule as unknown as RecurrenceRule
        ),
        dueTime: task.dueTime,
        labels: task.labels,
        subtasks: (task.subtasks as unknown as SubtaskDto[]).map((s) => ({ ...s, done: false })),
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
