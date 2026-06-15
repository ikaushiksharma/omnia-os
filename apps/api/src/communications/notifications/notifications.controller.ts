import { Controller, Post, Body, Delete, Get } from '@nestjs/common'
import { Session, type UserSession } from '@thallesp/nestjs-better-auth'
import { NotificationsService } from './notifications.service'
import { SubscribeDto } from './dto/subscribe.dto'

@Controller('communications/notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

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
}
