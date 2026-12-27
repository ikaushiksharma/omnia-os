import { EmailService } from './email.service'

/** Prisma only runs a query once it is awaited, so count those rather than calls. */
function setup() {
  const executed: unknown[] = []
  const updateMany = (args: unknown) => ({
    // biome-ignore lint/suspicious/noThenProperty: stands in for Prisma's lazy promise
    then: (resolve: (value: unknown) => void) => {
      executed.push(args)
      resolve({ count: 1 })
    }
  })
  const gmail = { modifyMessage: jest.fn(), sendMessage: jest.fn() }
  const prisma = { emailCache: { updateMany, findMany: jest.fn().mockResolvedValue([{}]) } }
  const triage = { triage: jest.fn().mockResolvedValue([{ messageId: 'm1', urgency: 'low' }]) }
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
