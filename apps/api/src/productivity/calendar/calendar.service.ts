import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { addDays } from 'date-fns'
import { google } from 'googleapis'
import { PrismaService } from '../../common/prisma/prisma.service'

@Injectable()
export class CalendarService {
  private readonly logger = new Logger(CalendarService.name)

  constructor(private readonly prisma: PrismaService) {}

  private async getAuth(userId: string) {
    const account = await this.prisma.account.findFirst({
      where: { userId, providerId: 'google' }
    })

    if (!account?.accessToken) {
      throw new NotFoundException(
        'Google account not linked. Sign in with Google to enable calendar.'
      )
    }

    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET
    )

    oauth2Client.setCredentials({
      access_token: account.accessToken,
      refresh_token: account.refreshToken ?? undefined
    })

    oauth2Client.on('tokens', async (tokens) => {
      if (tokens.access_token) {
        await this.prisma.account.updateMany({
          where: { userId, providerId: 'google' },
          data: {
            accessToken: tokens.access_token,
            accessTokenExpiresAt: tokens.expiry_date ? new Date(tokens.expiry_date) : undefined
          }
        })
      }
    })

    return oauth2Client
  }

  async syncEvents(userId: string) {
    const auth = await this.getAuth(userId)
    const calendar = google.calendar({ version: 'v3', auth })

    const now = new Date()
    const twoWeeksOut = addDays(now, 14)

    const res = await calendar.events.list({
      calendarId: 'primary',
      timeMin: now.toISOString(),
      timeMax: twoWeeksOut.toISOString(),
      singleEvents: true,
      orderBy: 'startTime'
    })

    const events = res.data.items ?? []
    let synced = 0

    for (const ev of events) {
      if (!ev.id) continue

      const startRaw = ev.start?.dateTime ?? ev.start?.date
      const endRaw = ev.end?.dateTime ?? ev.end?.date
      if (!startRaw || !endRaw) continue

      const startTime = new Date(startRaw)
      const endTime = new Date(endRaw)
      const allDay = !ev.start?.dateTime

      await this.prisma.calendarEvent.upsert({
        // People invited to the same meeting all get the same Google event id.
        where: { userId_googleEventId: { userId, googleEventId: ev.id } },
        update: {
          title: ev.summary ?? '(no title)',
          description: ev.description,
          startTime,
          endTime,
          allDay,
          color: ev.colorId
        },
        create: {
          userId,
          googleEventId: ev.id,
          title: ev.summary ?? '(no title)',
          description: ev.description,
          startTime,
          endTime,
          allDay,
          color: ev.colorId,
          isTask: false
        }
      })
      synced++
    }

    return { synced }
  }

  async getEvents(userId: string) {
    const now = new Date()
    const twoWeeksOut = addDays(now, 14)

    return this.prisma.calendarEvent.findMany({
      where: {
        userId,
        // Due tasks sent to Google come back as events, and the calendar already shows the tasks.
        isTask: false,
        // From yesterday, so today's all-day events are included.
        startTime: { gte: addDays(now, -1), lte: twoWeeksOut }
      },
      orderBy: { startTime: 'asc' }
    })
  }

  async pushTaskToCalendar(userId: string, taskId: string, title: string, dueDate: Date) {
    try {
      const auth = await this.getAuth(userId)
      const calendar = google.calendar({ version: 'v3', auth })

      // Check if already pushed
      const existing = await this.prisma.calendarEvent.findFirst({
        where: { userId, taskId, isTask: true }
      })

      const eventBody = {
        summary: `[Task] ${title}`,
        start: { date: dueDate.toISOString().split('T')[0] },
        end: { date: dueDate.toISOString().split('T')[0] }
      }

      if (existing?.googleEventId) {
        await calendar.events.update({
          calendarId: 'primary',
          eventId: existing.googleEventId,
          requestBody: eventBody
        })
      } else {
        const res = await calendar.events.insert({
          calendarId: 'primary',
          requestBody: eventBody
        })
        const googleEventId = res.data.id
        if (googleEventId) {
          await this.prisma.calendarEvent.create({
            data: {
              userId,
              googleEventId,
              title: eventBody.summary,
              startTime: dueDate,
              endTime: dueDate,
              allDay: true,
              isTask: true,
              taskId
            }
          })
        }
      }
    } catch (err) {
      this.logger.warn(`Could not push task ${taskId} to calendar: ${err}`)
    }
  }
}
