import { Body, Controller, Delete, Get, Headers, Post, UnauthorizedException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Session, type UserSession } from '@thallesp/nestjs-better-auth'
import { CronService } from './cron.service'
import { SubscribeDto } from './dto/subscribe.dto'
import { NotificationsService } from './notifications.service'

@Controller('communications/notifications')
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly cronService: CronService,
    private readonly configService: ConfigService
  ) {}

  @Get('vapid-public-key')
  getVapidPublicKey() {
    return { publicKey: this.notificationsService.getVapidPublicKey() }
  }

  @Post('subscribe')
  subscribe(@Session() session: UserSession, @Body() subscribeDto: SubscribeDto) {
    return this.notificationsService.subscribe(session.user.id, subscribeDto)
  }

  @Delete('unsubscribe')
  unsubscribe(@Session() session: UserSession, @Body('endpoint') endpoint: string) {
    return this.notificationsService.unsubscribe(session.user.id, endpoint)
  }

  /**
   * Vercel Cron fallback — called by Vercel Cron on schedule (every hour).
   * @nestjs/schedule does not run on serverless — this endpoint is the alternative.
   * Vercel automatically sets Authorization: Bearer <CRON_SECRET> on cron requests.
   */
  @Get('cron/reminders')
  async triggerReminders(@Headers('authorization') auth: string) {
    const secret = this.configService.get<string>('CRON_SECRET')
    const expected = secret ? `Bearer ${secret}` : null

    if (!expected || auth !== expected) {
      throw new UnauthorizedException('Invalid cron secret')
    }

    await this.cronService.handleReminders()
    return { ok: true }
  }

  @Get('cron/briefing')
  async triggerBriefing(@Headers('authorization') auth: string) {
    const secret = this.configService.get<string>('CRON_SECRET')
    const expected = secret ? `Bearer ${secret}` : null
    if (!expected || auth !== expected) throw new UnauthorizedException('Invalid cron secret')
    await this.cronService.handleDailyBriefing()
    return { ok: true }
  }

  @Get('cron/digest')
  async triggerDigest(@Headers('authorization') auth: string) {
    const secret = this.configService.get<string>('CRON_SECRET')
    const expected = secret ? `Bearer ${secret}` : null
    if (!expected || auth !== expected) throw new UnauthorizedException('Invalid cron secret')
    await this.cronService.handleWeeklyDigest()
    return { ok: true }
  }
}
