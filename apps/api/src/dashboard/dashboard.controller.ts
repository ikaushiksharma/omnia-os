import { Controller, DefaultValuePipe, Get, ParseIntPipe, Query } from '@nestjs/common'
import { Session } from '@thallesp/nestjs-better-auth'
import { BriefingService } from './briefing.service'
import { DashboardService } from './dashboard.service'

type UserSession = import('@thallesp/nestjs-better-auth').UserSession

@Controller('dashboard')
export class DashboardController {
  constructor(
    private readonly dashboardService: DashboardService,
    private readonly briefingService: BriefingService
  ) {}

  @Get()
  getDashboardData(
    @Session() session: UserSession,
    @Query('days', new DefaultValuePipe(30), ParseIntPipe) days: number,
    @Query('today') today?: string
  ) {
    return this.dashboardService.getDashboardData(session.user.id, days, today)
  }

  @Get('activity')
  getActivity(
    @Session() session: UserSession,
    @Query('days', new DefaultValuePipe(30), ParseIntPipe) days: number,
    @Query('today') today?: string
  ) {
    return this.dashboardService.getActivity(session.user.id, days, today)
  }

  @Get('briefing')
  getBriefing(@Session() session: UserSession) {
    return this.briefingService.getBriefing(session.user.id)
  }
}
