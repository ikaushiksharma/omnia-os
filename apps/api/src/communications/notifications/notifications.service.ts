import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import * as webPush from 'web-push'
import { PrismaService } from '../../common/prisma/prisma.service'
import { HabitRemindersService } from '../../lifestyle/habits/habit-reminders.service'
import type { SubscribeDto } from './dto/subscribe.dto'

export interface PushAction {
  action: string
  title: string
}

/** What the service worker (apps/web/public/sw.js) receives. */
export interface PushPayload {
  title: string
  body: string
  /** Replaces an earlier notification with the same tag instead of stacking. */
  tag?: string
  actions?: PushAction[]
  data?: { url?: string; habitId?: string; date?: string }
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name)
  private readonly configured: boolean

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly reminders: HabitRemindersService
  ) {
    const publicKey = this.configService.get<string>('VAPID_PUBLIC_KEY')
    const privateKey = this.configService.get<string>('VAPID_PRIVATE_KEY')
    const subject = this.configService.get<string>('VAPID_SUBJECT') || 'mailto:admin@example.com'
    this.configured = Boolean(publicKey && privateKey)
    if (publicKey && privateKey) webPush.setVapidDetails(subject, publicKey, privateKey)
  }

  getVapidPublicKey(): string {
    return this.configService.get<string>('VAPID_PUBLIC_KEY') || ''
  }

  async subscribe(userId: string, dto: SubscribeDto) {
    // An endpoint identifies one browser install; re-subscribing (or another account signing in
    // on the same browser) takes it over.
    await this.prisma.pushSubscription.upsert({
      where: { endpoint: dto.endpoint },
      create: { userId, endpoint: dto.endpoint, p256dh: dto.p256dh, auth: dto.auth },
      update: { userId, p256dh: dto.p256dh, auth: dto.auth }
    })
    if (dto.reminderTime) {
      await this.reminders.upsert(userId, null, { reminderTime: dto.reminderTime, isEnabled: true })
    }
    return { success: true }
  }

  async unsubscribe(userId: string, endpoint: string) {
    await this.prisma.pushSubscription.deleteMany({ where: { userId, endpoint } })
    return { success: true }
  }

  /** Whether the server still holds this browser's subscription (it may have been pruned). */
  async status(userId: string, endpoint: string) {
    const count = await this.prisma.pushSubscription.count({ where: { userId, endpoint } })
    return { subscribed: count > 0 }
  }

  async sendTest(userId: string) {
    const sent = await this.sendToUser(userId, {
      title: 'Notifications are on',
      body: 'This is what your habit reminders will look like.',
      tag: 'test',
      data: { url: '/lifestyle/habit-tracker' }
    })
    return { sent }
  }

  /** Sends to every device of a user; returns how many deliveries succeeded. */
  async sendToUser(userId: string, payload: PushPayload): Promise<number> {
    if (!this.configured) {
      this.logger.warn('VAPID keys are not configured — skipping push')
      return 0
    }
    const subs = await this.prisma.pushSubscription.findMany({ where: { userId } })
    const results = await Promise.allSettled(
      subs.map((sub) => this.deliver(sub.endpoint, { p256dh: sub.p256dh, auth: sub.auth }, payload))
    )
    return results.filter((r) => r.status === 'fulfilled' && r.value).length
  }

  private async deliver(
    endpoint: string,
    keys: { p256dh: string; auth: string },
    payload: PushPayload
  ): Promise<boolean> {
    try {
      await webPush.sendNotification({ endpoint, keys }, JSON.stringify(payload))
      return true
    } catch (error) {
      const statusCode = (error as { statusCode?: number }).statusCode
      if (statusCode === 404 || statusCode === 410) {
        // The browser dropped this subscription; stop sending to it.
        await this.prisma.pushSubscription.deleteMany({ where: { endpoint } })
      } else {
        this.logger.warn(
          `Push delivery failed (${statusCode ?? 'network'}): ${(error as Error).message}`
        )
      }
      return false
    }
  }
}
