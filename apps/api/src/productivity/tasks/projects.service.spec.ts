import { NotFoundException } from '@nestjs/common'
import { ProjectsService } from './projects.service'

const DONE = 'done'
const TODO = 'todo'
const now = new Date('2026-05-04T10:00:00Z')

function setup(existing: Record<string, unknown> = {}, openInSeries: unknown = null) {
  const task = {
    id: 't2',
    projectId: 'p1',
    userId: 'u1',
    columnId: 'doing',
    title: 'Water plants',
    labels: [],
    dueDate: now,
    completedAt: null,
    isRecurring: true,
    recurrenceRule: { type: 'daily', interval: 1 },
    recurrenceParentId: 't1',
    column: { isCompleted: false },
    ...existing
  }
  const prisma = {
    project: { findFirst: jest.fn().mockResolvedValue({ userId: 'u1' }) },
    column: {
      findFirst: jest.fn(({ where }) => {
        if (where.id) return Promise.resolve(where.id === DONE ? { isCompleted: true } : null)
        return Promise.resolve({ id: where.isCompleted ? DONE : TODO })
      })
    },
    task: {
      findFirst: jest.fn(({ where }) => {
        if (where.OR) return Promise.resolve(openInSeries)
        return Promise.resolve(where.columnId ? { position: 4 } : task)
      }),
      update: jest.fn(({ data }) => Promise.resolve({ ...task, ...data })),
      updateMany: jest.fn(),
      create: jest.fn()
    }
  }
  const calendar = { pushTaskToCalendar: jest.fn() }
  return { prisma, service: new ProjectsService(prisma as never, calendar as never) }
}

describe('ProjectsService', () => {
  it("refuses to put a task in another project's column", async () => {
    const { service, prisma } = setup()
    const task = { columnId: 'not-mine', title: 'x' }
    await expect(service.createTask('u1', 'p1', task as never)).rejects.toThrow(NotFoundException)
    expect(prisma.task.create).not.toHaveBeenCalled()
  })

  it('opens the next occurrence, in the column the task was in', async () => {
    const { service, prisma } = setup()
    await service.updateTask('u1', 'p1', 't2', { completedAt: now.toISOString() })
    expect(prisma.task.update.mock.calls[0]![0].data.columnId).toBe(DONE)
    expect(prisma.task.create).toHaveBeenCalledTimes(1)
    expect(prisma.task.create.mock.calls[0]![0].data).toMatchObject({
      columnId: 'doing',
      recurrenceParentId: 't1',
      dueDate: new Date('2026-05-05T10:00:00Z')
    })
  })

  it('does the same when the task is dragged to Completed', async () => {
    const { service, prisma } = setup()
    await service.moveTask('u1', 'p1', 't2', { columnId: DONE, position: 0 })
    expect(prisma.task.create).toHaveBeenCalledTimes(1)
  })

  it('does not open a second copy of a series', async () => {
    const { service, prisma } = setup({}, { id: 't3' })
    await service.updateTask('u1', 'p1', 't2', { completedAt: now.toISOString() })
    expect(prisma.task.create).not.toHaveBeenCalled()
  })

  it('takes a reopened task out of Completed', async () => {
    const { service, prisma } = setup({ completedAt: now, column: { isCompleted: true } })
    await service.updateTask('u1', 'p1', 't2', { completedAt: null })
    expect(prisma.task.update.mock.calls[0]![0].data).toEqual({ completedAt: null, columnId: TODO })
  })
})
