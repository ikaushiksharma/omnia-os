import { Module } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { DashboardModule } from '../../dashboard/dashboard.module'
import { EmailModule } from '../email/email.module'
import { CronService } from './cron.service'
import { NotificationsController } from './notifications.controller'
import { NotificationsService } from './notifications.service'

@Module({
  imports: [DashboardModule, EmailModule],
  controllers: [NotificationsController],
  providers: [NotificationsService, CronService, PrismaService]
})
export class NotificationsModule {}
