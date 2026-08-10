import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { ScheduleModule } from '@nestjs/schedule'
import { AuthModule } from '@thallesp/nestjs-better-auth'
import { AppController } from './app.controller'
import { AppService } from './app.service'
import { auth } from './auth'
import { PrismaService } from './common/prisma/prisma.service'
import { UserModule } from './common/user/user.module'
import { EmailModule } from './communications/email/email.module'
import { NotificationsModule } from './communications/notifications/notifications.module'
import { DashboardModule } from './dashboard/dashboard.module'
import { AnalyticsModule } from './lifestyle/analytics/analytics.module'
import { HabitsModule } from './lifestyle/habits/habits.module'
import { InvitationsModule } from './lifestyle/invitations/invitations.module'
import { WatchlistModule } from './lifestyle/watchlist/watchlist.module'
import { CalendarModule } from './productivity/calendar/calendar.module'
import { FocusModule } from './productivity/focus/focus.module'
import { NotesModule } from './productivity/notes/notes.module'
import { TasksModule } from './productivity/tasks/tasks.module'
import { SearchModule } from './search/search.module'
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    AuthModule.forRoot({ auth }),
    UserModule,
    WatchlistModule,
    InvitationsModule,
    NotesModule,
    EmailModule,
    TasksModule,
    DashboardModule,
    ScheduleModule.forRoot(),
    HabitsModule,
    AnalyticsModule,
    NotificationsModule,
    SearchModule,
    CalendarModule,
    FocusModule
  ],
  controllers: [AppController],
  providers: [AppService, PrismaService]
})
export class AppModule {}
