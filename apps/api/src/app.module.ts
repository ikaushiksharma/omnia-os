import { Module } from '@nestjs/common'
import { AppController } from './app.controller'
import { AppService } from './app.service'
import { PrismaService } from './common/prisma/prisma.service'
import { WatchlistModule } from './lifestyle/watchlist/watchlist.module'
import { InvitationsModule } from './lifestyle/invitations/invitations.module'
import { ConfigModule } from '@nestjs/config'
import { NotesModule } from './productivity/notes/notes.module'
import { AuthModule } from '@thallesp/nestjs-better-auth'
import { auth } from './auth'
import { EmailModule } from './communications/email/email.module'
import { TasksModule } from './productivity/tasks/tasks.module'
import { DashboardModule } from './dashboard/dashboard.module'
import { ScheduleModule } from '@nestjs/schedule'
import { HabitsModule } from './lifestyle/habits/habits.module'
import { AnalyticsModule } from './lifestyle/analytics/analytics.module'
import { NotificationsModule } from './communications/notifications/notifications.module'
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    AuthModule.forRoot({ auth }),
    WatchlistModule,
    InvitationsModule,
    NotesModule,
    EmailModule,
    TasksModule,
    DashboardModule,
    ScheduleModule.forRoot(),
    HabitsModule,
    AnalyticsModule,
    NotificationsModule
  ],
  controllers: [AppController],
  providers: [AppService, PrismaService]
})
export class AppModule {}
