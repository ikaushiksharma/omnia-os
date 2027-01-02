import { ForbiddenException, NotFoundException } from '@nestjs/common'
import { ProjectsService } from './projects.service'

// Better Auth is ESM-only, and Google is never called here.
jest.mock('../../auth/google-client', () => ({}))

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
    subtasks: [{ id: 's1', title: 'Balcony', done: true }],
    column: { isCompleted: false },
    ...existing
  }
  const prisma = {
    $transaction: jest.fn(async (run) => run(prisma)),
    $queryRaw: jest.fn(),
    project: {
      findFirst: jest.fn(({ where }) =>
        Promise.resolve({ userId: where.id === 'theirs' ? 'u2' : 'u1' })
      ),
      deleteMany: jest.fn().mockResolvedValue({ count: 0 })
    },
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
  const clock = { todayOf: jest.fn().mockResolvedValue('2026-05-04') }
  const service = new ProjectsService(prisma as never, calendar as never, clock as never)
  return { prisma, service }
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
      dueDate: new Date('2026-05-05T10:00:00Z'),
      subtasks: [{ id: 's1', title: 'Balcony', done: false }]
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

  it('serializes simultaneous completion from the editor and board on the same series', async () => {
    const { service, prisma } = setup()
    let release: () => void
    const lock = new Promise<void>((resolve) => {
      release = resolve
    })
    let completed = false
    prisma.$queryRaw.mockResolvedValueOnce([]).mockImplementationOnce(() => lock)
    const find = prisma.task.findFirst.getMockImplementation()!
    prisma.task.findFirst.mockImplementation(async (args) => {
      const row = await find(args)
      return args.where.id === 't2' && completed ? { ...row, completedAt: now } : row
    })
    prisma.task.create.mockImplementation(() => {
      completed = true
      release()
      return Promise.resolve()
    })
    await Promise.all([
      service.updateTask('u1', 'p1', 't2', { completedAt: now.toISOString() }),
      service.moveTask('u1', 'p1', 't2', { columnId: DONE, position: 0 })
    ])
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(2)
    expect(prisma.task.create).toHaveBeenCalledTimes(1)
  })

  it('takes a reopened task out of Completed', async () => {
    const { service, prisma } = setup({ completedAt: now, column: { isCompleted: true } })
    await service.updateTask('u1', 'p1', 't2', { completedAt: null })
    expect(prisma.task.update.mock.calls[0]![0].data).toEqual({ completedAt: null, columnId: TODO })
  })

  it("counts from the day it was done, in the user's zone, when it had no due date", async () => {
    const { service, prisma } = setup({ dueDate: null })
    await service.updateTask('u1', 'p1', 't2', { completedAt: now.toISOString() })
    expect(prisma.task.create.mock.calls[0]![0].data.dueDate).toEqual(new Date('2026-05-05'))
  })

  it("moves a task to another project, but never to someone else's", async () => {
    const { service, prisma } = setup()
    await service.updateTask('u1', 'p1', 't2', { projectId: 'p2' })
    expect(prisma.task.update.mock.calls[0]![0].data).toMatchObject({
      projectId: 'p2',
      columnId: TODO
    })
    await expect(service.updateTask('u1', 'p1', 't2', { projectId: 'theirs' })).rejects.toThrow(
      ForbiddenException
    )
  })

  it('refuses to delete the inbox', async () => {
    const { service, prisma } = setup()
    await expect(service.removeProject('u1', 'inbox')).rejects.toThrow(ForbiddenException)
    expect(prisma.project.deleteMany.mock.calls[0]![0].where.isInbox).toBe(false)
  })
})
