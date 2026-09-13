import { Module } from '@nestjs/common'
import { DashboardModule } from '../../dashboard/dashboard.module'
import { HabitsModule } from '../../lifestyle/habits/habits.module'
import { NotesModule } from '../../productivity/notes/notes.module'
import { EmailModule } from '../email/email.module'
import { CronService } from './cron.service'
import { NotificationsController } from './notifications.controller'
import { NotificationsService } from './notifications.service'

@Module({
  imports: [DashboardModule, EmailModule, HabitsModule, NotesModule],
  controllers: [NotificationsController],
  providers: [NotificationsService, CronService]
})
export class NotificationsModule {}
