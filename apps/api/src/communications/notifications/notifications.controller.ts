import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Post,
  Query,
  UnauthorizedException
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { AllowAnonymous, Session, type UserSession } from '@thallesp/nestjs-better-auth'
import { CronService } from './cron.service'
import { EndpointDto, SubscribeDto } from './dto/subscribe.dto'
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
  subscribe(@Session() session: UserSession, @Body() dto: SubscribeDto) {
    return this.notificationsService.subscribe(session.user.id, dto)
  }

  @Delete('unsubscribe')
  unsubscribe(@Session() session: UserSession, @Body() dto: EndpointDto) {
    return this.notificationsService.unsubscribe(session.user.id, dto.endpoint)
  }

  @Get('subscription')
  status(@Session() session: UserSession, @Query() q: EndpointDto) {
    return this.notificationsService.status(session.user.id, q.endpoint)
  }

  @Post('test')
  test(@Session() session: UserSession) {
    return this.notificationsService.sendTest(session.user.id)
  }

  /**
   * Serverless entry point for every time-based job (reminders, briefing, digest). Vercel Cron
   * calls it hourly with `Authorization: Bearer <CRON_SECRET>`; @nestjs/schedule does not run
   * there.
   */
  @AllowAnonymous()
  @Get('cron/hourly')
  async triggerHourly(@Headers('authorization') auth: string) {
    this.assertCron(auth)
    await this.cronService.handleHourly()
    return { ok: true }
  }

  @AllowAnonymous()
  @Get('cron/reminders')
  async triggerReminders(@Headers('authorization') auth: string) {
    this.assertCron(auth)
    return this.cronService.handleReminders()
  }

  @AllowAnonymous()
  @Get('cron/briefing')
  async triggerBriefing(@Headers('authorization') auth: string) {
    this.assertCron(auth)
    await this.cronService.handleDailyBriefing()
    return { ok: true }
  }

  @AllowAnonymous()
  @Get('cron/digest')
  async triggerDigest(@Headers('authorization') auth: string) {
    this.assertCron(auth)
    await this.cronService.handleWeeklyDigest()
    return { ok: true }
  }

  /** Exact bearer match; fails closed when CRON_SECRET is unset. */
  private assertCron(auth: string | undefined) {
    const secret = this.configService.get<string>('CRON_SECRET')
    if (!secret || auth !== `Bearer ${secret}`)
      throw new UnauthorizedException('Invalid cron secret')
  }
}
