import { Controller, Get, Query } from '@nestjs/common'
import { Session, type UserSession } from '@thallesp/nestjs-better-auth'
import { AnalyticsService } from './analytics.service'

@Controller('lifestyle/analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('heatmap')
  getHeatmap(@Session() session: UserSession, @Query('year') year?: string) {
    const targetYear = year ? parseInt(year, 10) : new Date().getFullYear()
    return this.analyticsService.getHeatmapData(session.user.id, targetYear)
  }

  @Get('trends')
  getTrends(@Session() session: UserSession) {
    return this.analyticsService.getTrendsData(session.user.id)
  }

  @Get('summary')
  getSummary(@Session() session: UserSession) {
    return this.analyticsService.getWeeklySummary(session.user.id)
  }

  @Get('streaks')
  getStreaks(@Session() session: UserSession) {
    return this.analyticsService.getStreaks(session.user.id)
  }
}
