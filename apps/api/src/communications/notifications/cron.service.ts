import { Injectable, Logger } from '@nestjs/common'
import { Cron, CronExpression } from '@nestjs/schedule'
import { PrismaService } from '../../common/prisma/prisma.service'
import { NotificationsService } from './notifications.service'
import { format } from 'date-fns'

@Injectable()
export class CronService {
  private readonly logger = new Logger(CronService.name)

  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  async handleReminders() {
    this.logger.debug('Running habit reminder cron job')
    const now = new Date()
    const currentHour = format(now, 'HH:00') // Matches HH:00 normalized times stored in DB
    const today = format(now, 'yyyy-MM-dd')

    // Find settings that match the current time
    const settings = await this.prisma.notificationSettings.findMany({
      where: {
        isEnabled: true,
        reminderTime: currentHour
      },
      include: { user: true }
    })

    for (const setting of settings) {
      // Check if user has incomplete habits for today
      const habits = await this.prisma.habit.findMany({
        where: { userId: setting.userId },
        include: {
          logs: {
            where: { date: today }
          }
        }
      })

      const incompleteHabits = habits.filter(
        (h) => h.logs.length === 0 || h.logs.every((l) => l.status !== 'completed')
      )

      if (incompleteHabits.length > 0) {
        // They have incomplete habits, send nudge
        const subscriptions = await this.prisma.pushSubscription.findMany({
          where: { userId: setting.userId }
        })

        // Contextual nudge logic: check streaks (simplified: just say you have pending habits)
        const title = 'Habit Reminder'
        const body = `You have ${incompleteHabits.length} habits left to complete today. Don't let your streak slip!`

        for (const sub of subscriptions) {
          await this.notificationsService.sendNotification(
            setting.userId,
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth }
            },
            { title, body }
          )
        }
      }
    }
  }
}
