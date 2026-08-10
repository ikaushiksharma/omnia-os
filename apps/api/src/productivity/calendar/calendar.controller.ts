import { Controller, Get, Post } from '@nestjs/common'
import { Session, type UserSession } from '@thallesp/nestjs-better-auth'
import { CalendarService } from './calendar.service'

@Controller('productivity/calendar')
export class CalendarController {
  constructor(private readonly calendarService: CalendarService) {}

  @Get('events')
  getEvents(@Session() session: UserSession) {
    return this.calendarService.getEvents(session.user.id)
  }

  @Post('sync')
  syncEvents(@Session() session: UserSession) {
    return this.calendarService.syncEvents(session.user.id)
  }
}
