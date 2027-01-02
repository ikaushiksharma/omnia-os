import { Injectable } from '@nestjs/common'
import { type gmail_v1, google } from 'googleapis'
import { googleClientFor } from '../../auth/google-client'
import { PrismaService } from '../../common/prisma/prisma.service'

@Injectable()
export class GmailService {
  constructor(private readonly prisma: PrismaService) {}

  private getAuth(userId: string) {
    return googleClientFor(this.prisma, userId, 'email')
  }

  async listMessages(userId: string, maxResults = 50, pageToken?: string) {
    const auth = await this.getAuth(userId)
    const gmail = google.gmail({ version: 'v1', auth })
    const res = await gmail.users.messages.list({
      userId: 'me',
      q: 'in:inbox',
      maxResults,
      pageToken
    })
    return res.data
  }

  async getMessage(userId: string, messageId: string) {
    const auth = await this.getAuth(userId)
    const gmail = google.gmail({ version: 'v1', auth })
    const res = await gmail.users.messages.get({
      userId: 'me',
      id: messageId,
      format: 'full'
    })
    return res.data
  }

  async getThread(userId: string, threadId: string) {
    const auth = await this.getAuth(userId)
    const gmail = google.gmail({ version: 'v1', auth })
    const res = await gmail.users.threads.get({
      userId: 'me',
      id: threadId,
      format: 'full'
    })
    return res.data
  }

  async sendMessage(userId: string, raw: string, threadId?: string) {
    const auth = await this.getAuth(userId)
    const gmail = google.gmail({ version: 'v1', auth })
    const res = await gmail.users.messages.send({
      userId: 'me',
      requestBody: { raw, ...(threadId ? { threadId } : {}) }
    })
    return res.data
  }

  async modifyMessage(
    userId: string,
    messageId: string,
    addLabels: string[],
    removeLabels: string[]
  ) {
    const auth = await this.getAuth(userId)
    const gmail = google.gmail({ version: 'v1', auth })
    const res = await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: { addLabelIds: addLabels, removeLabelIds: removeLabels }
    })
    return res.data
  }

  parseHeader(headers: gmail_v1.Schema$MessagePartHeader[], name: string): string {
    return headers.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value ?? ''
  }

  decodeBody(message: gmail_v1.Schema$Message): string {
    const parts = message.payload?.parts ?? []

    const findBody = (parts: gmail_v1.Schema$MessagePart[], mime: string): string | null => {
      for (const part of parts) {
        if (part.mimeType === mime && part.body?.data) {
          return Buffer.from(part.body.data, 'base64url').toString('utf-8')
        }
        if (part.parts) {
          const found = findBody(part.parts, mime)
          if (found) return found
        }
      }
      return null
    }

    // Prefer HTML, fall back to plain text, then snippet
    if (message.payload?.mimeType === 'text/html' && message.payload.body?.data) {
      return Buffer.from(message.payload.body.data, 'base64url').toString('utf-8')
    }
    if (message.payload?.mimeType === 'text/plain' && message.payload.body?.data) {
      return Buffer.from(message.payload.body.data, 'base64url').toString('utf-8')
    }
    return findBody(parts, 'text/html') ?? findBody(parts, 'text/plain') ?? message.snippet ?? ''
  }

  parseFrom(raw: string): { name: string | null; email: string } {
    const match = raw.match(/^(?:"?(.+?)"?\s+)?<?([^>@\s]+@[^>@\s]+)>?$/)
    return {
      name: match?.[1]?.replace(/"/g, '').trim() ?? null,
      email: match?.[2]?.trim() ?? raw
    }
  }
}
