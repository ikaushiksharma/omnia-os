import { FocusService } from './focus.service'

const dto = {
  id: '7e0c3c1e-6a6b-4c39-9a55-0d6f3a1f2b11',
  startedAt: '2026-12-26T18:00:00Z',
  endedAt: '2026-12-26T18:40:00Z',
  durationSeconds: 1500,
  completed: true,
  today: '2026-12-27'
}

function setup({ saved = 1, sessions = [] as unknown[], found = true } = {}) {
  const row = found ? { id: 'found' } : null
  const prisma = {
    $transaction: jest.fn(async (run) => run(prisma)),
    task: {
      findFirst: jest.fn().mockResolvedValue(row),
      findMany: jest.fn().mockResolvedValue([{ id: 't1', title: 'Write report' }])
    },
    habit: {
      findFirst: jest.fn().mockResolvedValue(row),
      findMany: jest.fn().mockResolvedValue([])
    },
    focusSession: {
      createMany: jest.fn().mockResolvedValue({ count: saved }),
      findMany: jest.fn().mockResolvedValue(sessions)
    }
  }
  const clock = {
    resolveToday: jest.fn().mockResolvedValue('2026-12-27'),
    timezoneOf: jest.fn().mockResolvedValue('Asia/Kolkata')
  }
  const habitLogs = { addFocusTime: jest.fn() }
  const service = new FocusService(prisma as never, clock as never, habitLogs as never)
  return { service, prisma, habitLogs }
}

describe('FocusService', () => {
  it('saves the time that ran, not the time since the start', async () => {
    const { service, prisma } = setup()
    await service.logSession('u1', dto)
    expect(prisma.focusSession.createMany.mock.calls[0]![0].data[0].durationSeconds).toBe(1500)
  })

  it('adds a session to its habit once, even when it is saved twice', async () => {
    const first = setup()
    await first.service.logSession('u1', { ...dto, habitId: 'h1' })
    expect(first.habitLogs.addFocusTime).toHaveBeenCalledWith(
      first.prisma,
      'u1',
      'found',
      '2026-12-27',
      {
        minutes: 25,
        completed: true
      }
    )
    const again = setup({ saved: 0 })
    await again.service.logSession('u1', { ...dto, habitId: 'h1' })
    expect(again.habitLogs.addFocusTime).not.toHaveBeenCalled()
  })

  it('rolls back the session if credit fails and allows one retry', async () => {
    const { service, prisma, habitLogs } = setup()
    let saved = false
    prisma.$transaction.mockImplementation(async (run) => {
      const result = await run({
        focusSession: { createMany: async () => ({ count: saved ? 0 : 1 }) }
      })
      saved = true
      return result
    })
    habitLogs.addFocusTime.mockRejectedValueOnce(new Error('write failed'))
    const save = () => service.logSession('u1', { ...dto, habitId: 'h1' })
    await expect(save()).rejects.toThrow('write failed')
    expect(saved).toBe(false)
    await expect(save()).resolves.toEqual({ saved: true })
    await expect(save()).resolves.toEqual({ saved: false })
    expect(habitLogs.addFocusTime).toHaveBeenCalledTimes(2)
  })

  it('keeps the time when the task is gone or belongs to someone else', async () => {
    const { service, prisma } = setup({ found: false })
    await service.logSession('u1', { ...dto, taskId: 'gone' })
    expect(prisma.focusSession.createMany.mock.calls[0]![0].data[0].taskId).toBeUndefined()
  })

  it("puts sessions on the user's day and adds them up per task", async () => {
    const session = (id: string, startedAt: string, completed = true) => ({
      id,
      startedAt: new Date(startedAt),
      durationSeconds: 600,
      completed,
      taskId: 't1',
      habitId: null
    })
    const { service } = setup({
      // 18:45 UTC is already 27 December in India.
      sessions: [session('a', '2026-12-26T18:45:00Z', false), session('b', '2026-12-26T18:00:00Z')]
    })
    const overview = await service.getOverview('u1')
    expect(overview).toMatchObject({
      todaySeconds: 600,
      completedToday: 0,
      byTarget: [{ id: 't1', title: 'Write report', seconds: 1200 }]
    })
    expect(overview.week).toHaveLength(7)
    expect(overview.week[5]).toEqual({ date: '2026-12-26', seconds: 600 })
  })
})
