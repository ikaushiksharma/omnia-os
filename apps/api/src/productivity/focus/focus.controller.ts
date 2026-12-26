import { Body, Controller, Get, Post, Query } from '@nestjs/common'
import { Session, type UserSession } from '@thallesp/nestjs-better-auth'
import { LogFocusDto } from './focus.dto'
import { FocusService } from './focus.service'

@Controller('productivity/focus')
export class FocusController {
  constructor(private readonly focusService: FocusService) {}

  @Post('sessions')
  logSession(@Session() session: UserSession, @Body() dto: LogFocusDto) {
    return this.focusService.logSession(session.user.id, dto)
  }

  /** Today, the last seven days, recent sessions and time per task. */
  @Get()
  getOverview(@Session() session: UserSession, @Query('today') today?: string) {
    return this.focusService.getOverview(session.user.id, today)
  }
}
