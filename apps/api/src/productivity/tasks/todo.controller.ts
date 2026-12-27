import { Body, Controller, Get, Post } from '@nestjs/common'
import { Session, type UserSession } from '@thallesp/nestjs-better-auth'
import { CreateQuickTaskDto, OrderMyDayDto } from './dto/task.dto'
import { ProjectsService } from './projects.service'

@Controller('productivity/todo')
export class TodoController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get('open')
  getOpenTasks(@Session() session: UserSession) {
    return this.projectsService.getOpenTasks(session.user.id)
  }

  @Get('completed')
  getCompletedTasks(@Session() session: UserSession) {
    return this.projectsService.getRecentlyCompletedTasks(session.user.id)
  }

  @Post('tasks')
  createQuickTask(@Session() session: UserSession, @Body() dto: CreateQuickTaskDto) {
    return this.projectsService.createQuickTask(session.user.id, dto)
  }

  @Post('my-day/order')
  orderMyDay(@Session() session: UserSession, @Body() dto: OrderMyDayDto) {
    return this.projectsService.orderMyDay(session.user.id, dto.taskIds)
  }
}
