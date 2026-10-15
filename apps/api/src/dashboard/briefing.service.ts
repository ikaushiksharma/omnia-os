import { GoogleGenerativeAI } from '@google/generative-ai'
import { Injectable, Logger } from '@nestjs/common'
import { endOfDay, startOfDay } from 'date-fns'
import { ClockService } from '../common/clock/clock.service'
import { PrismaService } from '../common/prisma/prisma.service'
import { localHourFor } from '../common/utils/dates'
import { HabitsService } from '../lifestyle/habits/habits.service'

export interface DailyBriefing {
  greeting: string
  taskHighlights: { id: string; title: string; priority: string; dueDate?: string }[]
  habitReminders: { id: string; name: string }[]
  emailAlerts: { id: string; subject: string; fromEmail: string }[]
  summary: string
}

@Injectable()
export class BriefingService {
  private readonly logger = new Logger(BriefingService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
    private readonly habits: HabitsService
  ) {}

  async getBriefing(userId: string): Promise<DailyBriefing> {
    const now = new Date()
    const timezone = await this.clock.timezoneOf(userId)

    const [urgentTasks, habitDay, urgentEmails, user] = await Promise.all([
      this.prisma.task.findMany({
        where: {
          userId,
          completedAt: null,
          OR: [
            { isUrgent: true },
            { dueDate: { lte: endOfDay(now) } },
            { myDayDate: startOfDay(now) }
          ]
        },
        orderBy: [{ isUrgent: 'desc' }, { dueDate: 'asc' }],
        take: 5
      }),
      // Same engine as every other surface: only habits scheduled today and still open.
      this.habits.day(userId, {}),
      this.prisma.emailCache.findMany({
        where: { userId, urgency: 'urgent', isRead: false },
        orderBy: { date: 'desc' },
        take: 3
      }),
      this.prisma.user.findUnique({ where: { id: userId }, select: { name: true } })
    ])

    const taskHighlights = urgentTasks.map((t) => ({
      id: t.id,
      title: t.title,
      priority: t.priority,
      dueDate: t.dueDate?.toISOString()
    }))

    const habitReminders = habitDay.items
      .filter((i) => i.needsAttention)
      .slice(0, 5)
      .map((i) => ({ id: i.habit.id, name: i.habit.name }))

    const emailAlerts = urgentEmails.map((e) => ({
      id: e.id,
      subject: e.subject,
      fromEmail: e.fromEmail
    }))

    const summary = await this.generateSummary(
      user?.name ?? 'there',
      taskHighlights,
      habitReminders,
      emailAlerts
    )

    const hour = Number(localHourFor(timezone, now).slice(0, 2))
    const greetingWord = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
    const greeting = `${greetingWord}, ${user?.name ?? 'there'}!`

    return { greeting, taskHighlights, habitReminders, emailAlerts, summary }
  }

  private async generateSummary(
    name: string,
    tasks: { title: string; priority: string }[],
    habits: { name: string }[],
    emails: { subject: string }[]
  ): Promise<string> {
    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      const parts: string[] = []
      if (tasks.length) parts.push(`${tasks.length} task(s) need attention`)
      if (habits.length) parts.push(`${habits.length} habit(s) pending`)
      if (emails.length) parts.push(`${emails.length} urgent email(s) unread`)
      return parts.length ? `${parts.join('. ')}.` : 'You are all caught up!'
    }

    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({ model: 'gemini-3.8-flash' })

    const prompt = `Write a short, friendly 1-2 sentence daily briefing summary for ${name}.
Tasks: ${tasks.map((t) => `${t.title} (${t.priority})`).join(', ') || 'none'}
Pending habits: ${habits.map((h) => h.name).join(', ') || 'none'}
Urgent emails: ${emails.map((e) => e.subject).join(', ') || 'none'}
Keep it motivating and concise.`

    try {
      const result = await model.generateContent(prompt)
      return result.response.text().trim()
    } catch (err) {
      this.logger.warn('Gemini briefing summary failed', err)
      return 'Have a productive day!'
    }
  }
}
