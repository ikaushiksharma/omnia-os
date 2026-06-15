import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import * as webPush from 'web-push'
import { PrismaService } from '../../common/prisma/prisma.service'
import { SubscribeDto } from './dto/subscribe.dto'

@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
    private configService: ConfigService
  ) {
    const vapidPublicKey = this.configService.get<string>('VAPID_PUBLIC_KEY')
    const vapidPrivateKey = this.configService.get<string>('VAPID_PRIVATE_KEY')
    const vapidSubject =
      this.configService.get<string>('VAPID_SUBJECT') || 'mailto:admin@example.com'

    if (vapidPublicKey && vapidPrivateKey) {
      webPush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey)
    }
  }

  getVapidPublicKey(): string {
    return this.configService.get<string>('VAPID_PUBLIC_KEY') || ''
  }

  async subscribe(userId: string, subscribeDto: SubscribeDto) {
    // Normalize reminderTime to HH:00 so cron (which runs on the hour) matches correctly
    const normalizedReminderTime = subscribeDto.reminderTime
      ? subscribeDto.reminderTime.split(':')[0].padStart(2, '0') + ':00'
      : undefined

    // Upsert subscription
    const existing = await this.prisma.pushSubscription.findFirst({
      where: { userId, endpoint: subscribeDto.endpoint }
    })

    if (existing) {
      await this.prisma.pushSubscription.update({
        where: { id: existing.id },
        data: {
          p256dh: subscribeDto.p256dh,
          auth: subscribeDto.auth
        }
      })
    } else {
      await this.prisma.pushSubscription.create({
        data: {
          userId,
          endpoint: subscribeDto.endpoint,
          p256dh: subscribeDto.p256dh,
          auth: subscribeDto.auth
        }
      })
    }

    if (normalizedReminderTime) {
      // Upsert notification settings
      const settings = await this.prisma.notificationSettings.findFirst({
        where: { userId, habitId: null }
      })

      if (settings) {
        await this.prisma.notificationSettings.update({
          where: { id: settings.id },
          data: { reminderTime: normalizedReminderTime }
        })
      } else {
        await this.prisma.notificationSettings.create({
          data: {
            userId,
            reminderTime: normalizedReminderTime,
            isEnabled: true
          }
        })
      }
    }

    return { success: true }
  }

  async unsubscribe(userId: string, endpoint: string) {
    await this.prisma.pushSubscription.deleteMany({
      where: { userId, endpoint }
    })
    return { success: true }
  }

  async sendNotification(
    userId: string,
    subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
    payload: any
  ) {
    try {
      await webPush.sendNotification(subscription, JSON.stringify(payload))
    } catch (error: any) {
      console.error('Error sending notification', error)
      if (error.statusCode === 410 || error.statusCode === 404) {
        // Subscription expired or not found — clean up from DB
        await this.prisma.pushSubscription.deleteMany({
          where: { userId, endpoint: subscription.endpoint }
        })
      }
    }
  }
}
