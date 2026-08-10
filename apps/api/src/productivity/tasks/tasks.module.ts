import { Module } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { CalendarModule } from '../calendar/calendar.module'
import { ProjectsController } from './projects.controller'
import { ProjectsService } from './projects.service'
import { TodoController } from './todo.controller'

@Module({
  imports: [CalendarModule],
  controllers: [ProjectsController, TodoController],
  providers: [ProjectsService, PrismaService]
})
export class TasksModule {}
