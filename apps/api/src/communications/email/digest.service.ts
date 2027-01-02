import { Injectable, Logger } from '@nestjs/common'
import { addDaysKey } from '@repo/core'
import { format, subDays } from 'date-fns'
import { Resend } from 'resend'
import { PrismaService } from '../../common/prisma/prisma.service'
import { todayFor } from '../../common/utils/dates'
import { HabitsService } from '../../lifestyle/habits/habits.service'

const escapeHtml = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!
  )

@Injectable()
export class DigestService {
  private readonly logger = new Logger(DigestService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly habits: HabitsService
  ) {}

  async sendDigest(userId: string, timezone = 'UTC'): Promise<void> {
    const apiKey = process.env.RESEND_API_KEY
    if (!apiKey) {
      this.logger.warn('RESEND_API_KEY not set — skipping digest')
      return
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, name: true }
    })
    if (!user) return

    // The last seven full days in the user's zone; today is still in progress.
    const today = todayFor(timezone)
    const to = addDaysKey(today, -1)
    const from = addDaysKey(today, -7)

    const [habitRates, tasks, notes] = await Promise.all([
      this.habits.periodRates(userId, from, to, today),
      this.prisma.task.findMany({
        where: {
          userId,
          updatedAt: { gte: subDays(new Date(), 7) }
        }
      }),
      this.prisma.note.count({
        where: {
          userId,
          deletedAt: null,
          createdAt: { gte: subDays(new Date(), 7) }
        }
      })
    ])

    // Skipped days and unscheduled days are neither hits nor misses.
    const habitStats: Record<string, { hit: number; missed: number }> = {}
    for (const r of habitRates)
      habitStats[r.name] = { hit: r.completed, missed: r.due - r.completed }

    const completedTasks = tasks.filter((t) => t.completedAt !== null).length
    const overdueTasks = tasks.filter(
      (t) => t.completedAt === null && t.dueDate && new Date(t.dueDate) < new Date()
    ).length

    const html = this.buildEmailHtml(user.name, habitStats, completedTasks, overdueTasks, notes)

    const resend = new Resend(apiKey)
    try {
      // Resend reports a failure in its answer instead of throwing.
      const { error } = await resend.emails.send({
        from: process.env.RESEND_FROM_EMAIL || 'Omnia OS <noreply@omnia-os.app>',
        to: user.email,
        subject: `Your Weekly Review — ${format(new Date(), 'MMM d, yyyy')}`,
        html
      })
      if (error) throw error
      this.logger.log(`Weekly digest sent to ${user.email}`)
    } catch (err) {
      this.logger.error(`Failed to send digest to ${user.email}`, err)
      throw err
    }
  }

  private buildEmailHtml(
    name: string | null,
    habitStats: Record<string, { hit: number; missed: number }>,
    completedTasks: number,
    overdueTasks: number,
    notesCreated: number
  ): string {
    const habitRows = Object.entries(habitStats)
      .map(
        ([habit, s]) =>
          `<tr><td style="padding:6px 12px">${escapeHtml(habit)}</td><td style="padding:6px 12px;color:#22c55e">${s.hit}</td><td style="padding:6px 12px;color:#ef4444">${s.missed}</td></tr>`
      )
      .join('')

    return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"/></head>
<body style="font-family:sans-serif;max-width:600px;margin:auto;padding:24px;background:#0f0f0f;color:#e5e5e5">
  <h1 style="font-size:22px;margin-bottom:4px">Weekly Review</h1>
  <p style="color:#a1a1aa;margin-top:0">Hi ${escapeHtml(name ?? 'there')} — here's your last 7 days.</p>

  <h2 style="font-size:16px;margin-top:24px">Tasks</h2>
  <p>✅ Completed: <strong>${completedTasks}</strong> &nbsp; ⚠️ Overdue: <strong>${overdueTasks}</strong></p>

  <h2 style="font-size:16px;margin-top:24px">Notes</h2>
  <p>📝 Created: <strong>${notesCreated}</strong></p>

  ${
    Object.keys(habitStats).length > 0
      ? `<h2 style="font-size:16px;margin-top:24px">Habits</h2>
  <table style="border-collapse:collapse;width:100%">
    <thead><tr><th style="text-align:left;padding:6px 12px;border-bottom:1px solid #333">Habit</th><th style="padding:6px 12px;border-bottom:1px solid #333">Hit</th><th style="padding:6px 12px;border-bottom:1px solid #333">Missed</th></tr></thead>
    <tbody>${habitRows}</tbody>
  </table>`
      : ''
  }

  <p style="margin-top:32px;color:#71717a;font-size:12px">You're receiving this because you use Omnia OS. Sent every Sunday.</p>
</body>
</html>`
  }
}
