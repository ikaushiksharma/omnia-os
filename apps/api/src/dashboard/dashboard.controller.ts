import { Controller, Get } from '@nestjs/common'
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
  getDashboardData(@Session() session: UserSession) {
    return this.dashboardService.getDashboardData(session.user.id)
  }

  @Get('briefing')
  getBriefing(@Session() session: UserSession) {
    return this.briefingService.getBriefing(session.user.id)
  }
}
