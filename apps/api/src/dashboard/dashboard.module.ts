import { Module } from '@nestjs/common'
import { PrismaModule } from '../common/prisma/prisma.module'
import { BriefingService } from './briefing.service'
import { DashboardController } from './dashboard.controller'
import { DashboardService } from './dashboard.service'

@Module({
  imports: [PrismaModule],
  controllers: [DashboardController],
  providers: [DashboardService, BriefingService],
  exports: [BriefingService]
})
export class DashboardModule {}
