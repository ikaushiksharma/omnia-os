import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { SubscribeDto } from './dto/subscribe.dto'
import * as webPush from 'web-push'
import { ConfigService } from '@nestjs/config'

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

  async subscribe(userId: string, subscribeDto: SubscribeDto) {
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

    if (subscribeDto.reminderTime) {
      // Upsert notification settings
      const settings = await this.prisma.notificationSettings.findFirst({
        where: { userId, habitId: null }
      })

      if (settings) {
        await this.prisma.notificationSettings.update({
          where: { id: settings.id },
          data: { reminderTime: subscribeDto.reminderTime }
        })
      } else {
        await this.prisma.notificationSettings.create({
          data: {
            userId,
            reminderTime: subscribeDto.reminderTime,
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
    subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
    payload: any
  ) {
    try {
      await webPush.sendNotification(subscription, JSON.stringify(payload))
    } catch (error: any) {
      console.error('Error sending notification', error)
      if (error.statusCode === 410 || error.statusCode === 404) {
        // Subscription expired or not found
      }
    }
  }
}
