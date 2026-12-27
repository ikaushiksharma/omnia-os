import { Injectable, Logger } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { AiTriageService } from './ai-triage.service'
import type { SendEmailDto } from './dto/email.dto'
import { GmailService } from './gmail.service'

/** A line break would end the header and start a new one. */
const singleLine = (value: string) => value.replace(/[\r\n]+/g, ' ')

/** Mail headers are ASCII; anything else is sent as an RFC 2047 encoded word. */
const encodeHeader = (value: string) => {
  const line = singleLine(value)
  return /^[\x20-\x7e]*$/.test(line) ? line : `=?UTF-8?B?${Buffer.from(line).toString('base64')}?=`
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly gmail: GmailService,
    private readonly aiTriage: AiTriageService
  ) {}

  async syncInbox(userId: string, maxResults = 50) {
    this.logger.log(`Syncing inbox for user ${userId}`)
    const listRes = await this.gmail.listMessages(userId, maxResults)
    const messages = listRes.messages ?? []

    if (messages.length === 0) return { synced: 0 }

    const fetched = await Promise.all(
      messages.filter((m) => m.id).map((m) => this.gmail.getMessage(userId, m.id!))
    )

    for (const msg of fetched) {
      if (!msg.id || !msg.threadId) continue
      const headers = msg.payload?.headers ?? []
      const from = this.gmail.parseFrom(this.gmail.parseHeader(headers, 'From'))

      await this.prisma.emailCache.upsert({
        where: { messageId: msg.id },
        update: {
          isRead: !(msg.labelIds?.includes('UNREAD') ?? false),
          isStarred: msg.labelIds?.includes('STARRED') ?? false,
          labels: msg.labelIds ?? []
        },
        create: {
          userId,
          threadId: msg.threadId,
          messageId: msg.id,
          subject: this.gmail.parseHeader(headers, 'Subject') || '(no subject)',
          fromEmail: from.email,
          fromName: from.name,
          toEmail: this.gmail.parseHeader(headers, 'To') || null,
          snippet: msg.snippet ?? '',
          date: new Date(Number(msg.internalDate)),
          isRead: !(msg.labelIds?.includes('UNREAD') ?? false),
          isStarred: msg.labelIds?.includes('STARRED') ?? false,
          labels: msg.labelIds ?? []
        }
      })
    }

    return { synced: fetched.length }
  }

  async listEmails(userId: string, page = 1, pageSize = 20, urgency?: string) {
    const where = {
      userId,
      ...(urgency ? { urgency } : {})
    }

    const [total, items] = await Promise.all([
      this.prisma.emailCache.count({ where }),
      this.prisma.emailCache.findMany({
        where,
        orderBy: { date: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          messageId: true,
          threadId: true,
          subject: true,
          fromEmail: true,
          fromName: true,
          snippet: true,
          date: true,
          isRead: true,
          isStarred: true,
          labels: true,
          urgency: true,
          aiCategory: true,
          aiReason: true
        }
      })
    ])

    return { total, page, pageSize, items }
  }

  async getMessageBody(userId: string, messageId: string) {
    const msg = await this.gmail.getMessage(userId, messageId)
    const headers = msg.payload?.headers ?? []
    return {
      messageId: msg.id,
      threadId: msg.threadId,
      subject: this.gmail.parseHeader(headers, 'Subject'),
      from: this.gmail.parseHeader(headers, 'From'),
      to: this.gmail.parseHeader(headers, 'To'),
      date: msg.internalDate ? new Date(Number(msg.internalDate)) : null,
      body: this.gmail.decodeBody(msg),
      labelIds: msg.labelIds ?? []
    }
  }

  async getThread(userId: string, threadId: string) {
    const thread = await this.gmail.getThread(userId, threadId)
    return {
      threadId: thread.id,
      historyId: thread.historyId,
      messages: thread.messages?.map((m) => {
        const headers = m.payload?.headers ?? []
        return {
          messageId: m.id,
          subject: this.gmail.parseHeader(headers, 'Subject'),
          from: this.gmail.parseHeader(headers, 'From'),
          to: this.gmail.parseHeader(headers, 'To'),
          date: m.internalDate ? new Date(Number(m.internalDate)) : null,
          snippet: m.snippet,
          labelIds: m.labelIds ?? [],
          body: this.gmail.decodeBody(m)
        }
      })
    }
  }

  async sendEmail(userId: string, dto: SendEmailDto) {
    const raw = this.buildRaw(dto)
    return this.gmail.sendMessage(userId, raw, dto.threadId)
  }

  async triageInbox(userId: string) {
    const untriaged = await this.prisma.emailCache.findMany({
      where: { userId, urgency: null },
      orderBy: { date: 'desc' },
      take: 50,
      select: { messageId: true, subject: true, fromEmail: true, snippet: true }
    })

    if (untriaged.length === 0) return { triaged: 0 }

    const results = await this.aiTriage.triage(untriaged)

    // Model output is untrusted. An undefined messageId would drop the Prisma filter.
    if (!Array.isArray(results)) return { triaged: 0 }
    const pending = new Set(untriaged.map((email) => email.messageId))
    const updates: Promise<{ count: number }>[] = []
    for (const row of results) {
      if (
        !row ||
        typeof row.messageId !== 'string' ||
        !['urgent', 'normal', 'low'].includes(row.urgency) ||
        !['work', 'personal', 'newsletter', 'notification', 'promotional', 'other'].includes(
          row.aiCategory
        ) ||
        typeof row.aiReason !== 'string' ||
        !pending.delete(row.messageId)
      )
        continue
      const { messageId, urgency, aiCategory, aiReason } = row
      updates.push(
        this.prisma.emailCache.updateMany({
          where: { messageId, userId, urgency: null },
          data: { urgency, aiCategory, aiReason }
        })
      )
    }
    const saved = await Promise.all(updates)
    return { triaged: saved.reduce((sum, row) => sum + row.count, 0) }
  }

  async syncAllUsers() {
    this.logger.log('Starting global email synchronization')
    const accounts = await this.prisma.account.findMany({
      where: { providerId: 'google' },
      select: { userId: true }
    })

    const userIds = [...new Set(accounts.map((a) => a.userId))]
    this.logger.log(`Found ${userIds.length} users with Google accounts`)

    for (const userId of userIds) {
      try {
        await this.syncInbox(userId)
        await this.triageInbox(userId)
      } catch (error) {
        this.logger.error(`Failed to sync email for user ${userId}:`, error)
      }
    }

    return { usersSynced: userIds.length }
  }

  async markRead(userId: string, messageId: string, isRead: boolean) {
    await this.gmail.modifyMessage(
      userId,
      messageId,
      isRead ? [] : ['UNREAD'],
      isRead ? ['UNREAD'] : []
    )
    await this.prisma.emailCache.updateMany({
      where: { messageId, userId },
      data: { isRead }
    })
    return { isRead, messageId }
  }

  async toggleStar(userId: string, messageId: string, starred: boolean) {
    await this.gmail.modifyMessage(
      userId,
      messageId,
      starred ? ['STARRED'] : [],
      starred ? [] : ['STARRED']
    )
    await this.prisma.emailCache.updateMany({
      where: { messageId, userId },
      data: { isStarred: starred }
    })
    return { starred, messageId }
  }

  private buildRaw(dto: SendEmailDto): string {
    const lines: string[] = []
    lines.push(`To: ${dto.to}`)
    lines.push(`Subject: ${encodeHeader(dto.subject)}`)
    lines.push('MIME-Version: 1.0')
    lines.push('Content-Type: text/html; charset=utf-8')
    if (dto.inReplyTo) {
      const inReplyTo = singleLine(dto.inReplyTo)
      lines.push(`In-Reply-To: ${inReplyTo}`)
      lines.push(`References: ${inReplyTo}`)
    }
    lines.push('')
    lines.push(dto.body)
    return Buffer.from(lines.join('\r\n')).toString('base64url')
  }
}
