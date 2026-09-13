import { Module } from '@nestjs/common'
import { HabitsModule } from '../lifestyle/habits/habits.module'
import { BriefingService } from './briefing.service'
import { DashboardController } from './dashboard.controller'
import { DashboardService } from './dashboard.service'

@Module({
  imports: [HabitsModule],
  controllers: [DashboardController],
  providers: [DashboardService, BriefingService],
  exports: [BriefingService]
})
export class DashboardModule {}
