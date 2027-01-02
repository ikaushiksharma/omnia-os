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

/** One user in India, kept in memory the way the database would. */
function makeUser(sendDigest = jest.fn().mockResolvedValue(undefined)) {
  const user: Record<string, string | null> = {
    id: 'u1',
    timezone: 'Asia/Kolkata',
    lastBriefingOn: null,
    lastDigestOn: null
  }
  const prisma = {
    user: {
      findMany: jest.fn().mockResolvedValue([user]),
      update: jest.fn(async ({ data }) => Object.assign(user, data)),
      updateMany: jest.fn(async ({ data }) => {
        const [field, today] = Object.entries(data)[0] as [string, string]
        if (user[field] === today) return { count: 0 }
        user[field] = today
        return { count: 1 }
      })
    }
  }
  const sendToUser = jest.fn().mockResolvedValue(1)
  const service = new CronService(
    prisma as never,
    { sendToUser } as never,
    { getBriefing: async () => ({ greeting: 'Good morning', summary: '' }) } as never,
    { sendDigest } as never,
    {} as never
  )
  return { service, sendToUser, sendDigest }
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

  it('still sends when the hourly job runs late, but not much later', async () => {
    const setting = {
      id: 's1',
      userId: 'in',
      habitId: null,
      reminderTime: '20:00',
      lastSentOn: null,
      user: { timezone: 'Asia/Kolkata' }
    }
    const sentAt = async (time: string) => {
      const { service, notifications } = makeService([setting], [habit('a')])
      await service.handleReminders(new Date(time))
      return notifications.sendToUser.mock.calls.length
    }
    expect(await sentAt('2026-09-16T14:25:00Z')).toBe(0) // 19:55
    expect(await sentAt('2026-09-16T15:40:00Z')).toBe(1) // 21:10
    expect(await sentAt('2026-09-16T17:55:00Z')).toBe(1) // 23:25
    const morning = makeService([{ ...setting, reminderTime: '08:00' }], [habit('a')])
    await morning.service.handleReminders(new Date('2026-09-16T15:40:00Z'))
    expect(morning.notifications.sendToUser).not.toHaveBeenCalled()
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

describe('CronService briefing and digest', () => {
  it('sends the briefing once a day, also when the job runs late or twice', async () => {
    const { service, sendToUser } = makeUser()
    await service.handleDailyBriefing(new Date('2026-09-16T01:20:00Z')) // 06:50
    expect(sendToUser).not.toHaveBeenCalled()
    const late = new Date('2026-09-16T02:40:00Z') // 08:10
    await Promise.all([service.handleDailyBriefing(late), service.handleDailyBriefing(late)])
    expect(sendToUser).toHaveBeenCalledTimes(1)
    await service.handleDailyBriefing(new Date('2026-09-17T01:40:00Z'))
    expect(sendToUser).toHaveBeenCalledTimes(2)
  })

  it('tries a failed digest again on the next run', async () => {
    const { service, sendDigest } = makeUser(
      jest.fn().mockRejectedValueOnce(new Error('mail is down')).mockResolvedValue(undefined)
    )
    // Sunday 20:10, 21:10 and 22:10
    for (const hour of ['14:40', '15:40', '16:40'])
      await service.handleWeeklyDigest(new Date(`2026-09-20T${hour}:00Z`))
    expect(sendDigest).toHaveBeenCalledTimes(2)
  })
})
