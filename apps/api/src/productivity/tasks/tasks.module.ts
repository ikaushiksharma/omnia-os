import { Module } from '@nestjs/common'
import { CalendarModule } from '../calendar/calendar.module'
import { ProjectsController } from './projects.controller'
import { ProjectsService } from './projects.service'
import { TodoController } from './todo.controller'

@Module({
  imports: [CalendarModule],
  controllers: [ProjectsController, TodoController],
  providers: [ProjectsService]
})
export class TasksModule {}
