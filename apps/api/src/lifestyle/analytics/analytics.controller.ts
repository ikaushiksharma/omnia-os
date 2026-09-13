import { Controller, Get, Query } from '@nestjs/common'
import { Session, type UserSession } from '@thallesp/nestjs-better-auth'
import { DayQueryDto, RangeQueryDto } from '../habits/dto/habit-queries.dto'
import { AnalyticsService } from './analytics.service'

@Controller('lifestyle/analytics')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get('overview')
  overview(@Session() session: UserSession, @Query() q: RangeQueryDto) {
    return this.analytics.overview(session.user.id, q)
  }

  @Get('insight')
  insight(@Session() session: UserSession, @Query() q: DayQueryDto) {
    return this.analytics.weeklyInsight(session.user.id, q.today)
  }
}
