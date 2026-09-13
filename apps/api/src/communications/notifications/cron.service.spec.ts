import { CronService } from './cron.service'

type Setting = {
  id: string
  userId: string
  habitId: string | null
  reminderTime: string
  lastSentOn: string | null
  user: { timezone: string | null }
}

function makeService(settings: Setting[], habits: unknown[]) {
  const prisma = {
    notificationSettings: {
      findMany: jest.fn().mockResolvedValue(settings),
      updateMany: jest.fn().mockResolvedValue({ count: 1 })
    },
    habit: { findMany: jest.fn().mockResolvedValue(habits) }
  }
  const notifications = { sendToUser: jest.fn().mockResolvedValue(1) }
  const service = new CronService(
    prisma as never,
    notifications as never,
    {} as never,
    {} as never,
    {} as never
  )
  return { service, prisma, notifications }
}

const habit = (id: string, overrides: Record<string, unknown> = {}) => ({
  id,
  name: `Habit ${id}`,
  icon: null,
  type: 'boolean',
  targetValue: null,
  frequencyType: 'daily',
  frequencyValues: null,
  startDate: '2026-01-01',
  logs: [],
  ...overrides
})

describe('CronService.handleReminders', () => {
  // 14:30Z = 20:00 in Asia/Kolkata, 07:30 in America/Los_Angeles
  const now = new Date('2026-09-16T14:30:00Z')

  it("matches the reminder against the user's local hour", async () => {
    const { service, notifications } = makeService(
      [
        {
          id: 's1',
          userId: 'in',
          habitId: null,
          reminderTime: '20:00',
          lastSentOn: null,
          user: { timezone: 'Asia/Kolkata' }
        },
        {
          id: 's2',
          userId: 'la',
          habitId: null,
          reminderTime: '20:00',
          lastSentOn: null,
          user: { timezone: 'America/Los_Angeles' }
        }
      ],
      [habit('a')]
    )
    const result = await service.handleReminders(now)
    expect(result.users).toBe(1)
    expect(notifications.sendToUser).toHaveBeenCalledTimes(1)
    expect(notifications.sendToUser.mock.calls[0][0]).toBe('in')
  })

  it('does not send twice on the same local day', async () => {
    const { service, notifications } = makeService(
      [
        {
          id: 's1',
          userId: 'in',
          habitId: null,
          reminderTime: '20:00',
          lastSentOn: '2026-09-16',
          user: { timezone: 'Asia/Kolkata' }
        }
      ],
      [habit('a')]
    )
    await service.handleReminders(now)
    expect(notifications.sendToUser).not.toHaveBeenCalled()
  })

  it('stays quiet for habits that are done, skipped, or not scheduled today', async () => {
    const { service, notifications, prisma } = makeService(
      [
        {
          id: 's1',
          userId: 'in',
          habitId: null,
          reminderTime: '20:00',
          lastSentOn: null,
          user: { timezone: 'Asia/Kolkata' }
        }
      ],
      [
        habit('done', { logs: [{ date: '2026-09-16', status: 'completed', value: null }] }),
        habit('skip', { logs: [{ date: '2026-09-16', status: 'skipped', value: null }] }),
        habit('mwf', { frequencyType: 'specific_days', frequencyValues: [1, 5] }) // Wednesday
      ]
    )
    await service.handleReminders(now)
    expect(notifications.sendToUser).not.toHaveBeenCalled()
    // Still marked processed so the next hourly run doesn't re-evaluate.
    expect(prisma.notificationSettings.updateMany).toHaveBeenCalled()
  })

  it('offers "Mark done" when exactly one habit is left', async () => {
    const { service, notifications } = makeService(
      [
        {
          id: 's1',
          userId: 'in',
          habitId: null,
          reminderTime: '20:00',
          lastSentOn: null,
          user: { timezone: 'Asia/Kolkata' }
        }
      ],
      [habit('a'), habit('b', { logs: [{ date: '2026-09-16', status: 'completed', value: null }] })]
    )
    await service.handleReminders(now)
    const payload = notifications.sendToUser.mock.calls[0][1]
    expect(payload.actions.map((a: { action: string }) => a.action)).toEqual(['done', 'open'])
    expect(payload.data).toMatchObject({ habitId: 'a', date: '2026-09-16' })
  })
})
