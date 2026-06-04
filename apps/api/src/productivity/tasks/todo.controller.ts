import { Body, Controller, Get, Post } from '@nestjs/common'
import { Session, type UserSession } from '@thallesp/nestjs-better-auth'
import { ProjectsService } from './projects.service'
import { CreateQuickTaskDto } from './dto/task.dto'

@Controller('productivity/todo')
export class TodoController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get('my-day')
  getMyDay(@Session() session: UserSession) {
    return this.projectsService.getMyDayTasks(session.user.id)
  }

  @Get('my-day/suggestions')
  getMyDaySuggestions(@Session() session: UserSession) {
    return this.projectsService.getMyDaySuggestions(session.user.id)
  }

  @Get('matrix')
  getEisenhowerTasks(@Session() session: UserSession) {
    return this.projectsService.getEisenhowerTasks(session.user.id)
  }

  @Get('backlog')
  getBacklog(@Session() session: UserSession) {
    return this.projectsService.getBacklogTasks(session.user.id)
  }

  @Get('calendar')
  getCalendarTasks(@Session() session: UserSession) {
    return this.projectsService.getCalendarTasks(session.user.id)
  }

  // ── Inbox / quick tasks ───────────────────────────────────────────────────

  @Post('tasks')
  createQuickTask(@Session() session: UserSession, @Body() dto: CreateQuickTaskDto) {
    return this.projectsService.createQuickTask(session.user.id, dto)
  }

  @Get('tasks')
  getInboxTasks(@Session() session: UserSession) {
    return this.projectsService.getInboxTasks(session.user.id)
  }

  @Get('completed')
  getCompletedTasks(@Session() session: UserSession) {
    return this.projectsService.getRecentlyCompletedTasks(session.user.id)
  }
}
