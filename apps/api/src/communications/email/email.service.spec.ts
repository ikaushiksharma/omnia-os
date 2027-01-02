import { EmailService } from './email.service'

// Better Auth is ESM-only, and Google is never called here.
jest.mock('../../auth/google-client', () => ({}))

/** Prisma only runs a query once it is awaited, so count those rather than calls. */
const valid = { messageId: 'm1', urgency: 'low', aiCategory: 'other', aiReason: 'FYI' }

function setup(results: unknown = [valid], count = 1) {
  const executed: unknown[] = []
  const updateMany = (args: unknown) => ({
    // biome-ignore lint/suspicious/noThenProperty: stands in for Prisma's lazy promise
    then: (resolve: (value: unknown) => void) => {
      executed.push(args)
      resolve({ count })
    }
  })
  const gmail = { modifyMessage: jest.fn(), sendMessage: jest.fn() }
  const prisma = {
    emailCache: { updateMany, findMany: jest.fn().mockResolvedValue([{ messageId: 'm1' }]) }
  }
  const triage = { triage: jest.fn().mockResolvedValue(results) }
  const service = new EmailService(prisma as never, gmail as never, triage as never)
  return { service, gmail, executed }
}

describe('EmailService', () => {
  it('saves the star locally', async () => {
    const { service, executed } = setup()
    await service.toggleStar('u1', 'm1', true)
    expect(executed).toEqual([
      { where: { messageId: 'm1', userId: 'u1' }, data: { isStarred: true } }
    ])
  })

  it("only triages the user's own mail", async () => {
    const { service, executed } = setup()
    await service.triageInbox('u1')
    expect(executed).toMatchObject([{ where: { messageId: 'm1', userId: 'u1' } }])
  })

  it('rejects malformed, duplicate and out-of-batch results and only touches pending mail', async () => {
    const { service, executed } = setup([
      null,
      {},
      { ...valid, messageId: undefined },
      { ...valid, messageId: 'other' },
      { ...valid, urgency: 'bad' },
      { ...valid, aiCategory: 'bad' },
      { ...valid, aiReason: 3 },
      valid,
      valid
    ])
    expect(await service.triageInbox('u1')).toEqual({ triaged: 1 })
    expect(executed).toEqual([
      {
        where: { userId: 'u1', messageId: 'm1', urgency: null },
        data: { urgency: 'low', aiCategory: 'other', aiReason: 'FYI' }
      }
    ])
  })

  it('reports no changes for a malformed response or an already processed message', async () => {
    expect(await setup({}).service.triageInbox('u1')).toEqual({ triaged: 0 })
    expect(await setup([valid], 0).service.triageInbox('u1')).toEqual({ triaged: 0 })
  })

  it('encodes the subject and keeps it on one line', async () => {
    const { service, gmail } = setup()
    const send = async (subject: string) => {
      await service.sendEmail('u1', { to: 'a@example.com', subject, body: 'x' })
      const raw = gmail.sendMessage.mock.lastCall?.[1] as string
      return Buffer.from(raw, 'base64url').toString().split('\r\n\r\n')[0]
    }
    expect(await send('Caf\u00e9')).toContain('Subject: =?UTF-8?B?Q2Fmw6k=?=')
    expect(await send('Hi\r\nBcc: b@example.com')).toContain('Subject: Hi Bcc: b@example.com')
  })
})
