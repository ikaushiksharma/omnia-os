import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common'
import { Session, type UserSession } from '@thallesp/nestjs-better-auth'
import { clampInt } from '../../common/utils/numbers'
import { FocusService, type SessionType } from './focus.service'

@Controller('productivity/focus')
export class FocusController {
  constructor(private readonly focusService: FocusService) {}

  @Post('start')
  startSession(
    @Session() session: UserSession,
    @Body('sessionType') sessionType: SessionType,
    @Body('taskId') taskId?: string
  ) {
    return this.focusService.startSession(session.user.id, sessionType, taskId)
  }

  @Post(':id/end')
  endSession(@Session() session: UserSession, @Param('id') id: string) {
    return this.focusService.endSession(session.user.id, id)
  }

  @Get('history')
  getHistory(@Session() session: UserSession, @Query('limit') limit?: string) {
    return this.focusService.getHistory(session.user.id, clampInt(limit, 1, 100, 20))
  }

  @Get('daily-stats')
  getDailyStats(@Session() session: UserSession) {
    return this.focusService.getDailyStats(session.user.id)
  }
}
