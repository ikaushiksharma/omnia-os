import { Body, Controller, Delete, Get, Param, Patch, Post } from "@nestjs/common";
import { Session, type UserSession } from "@thallesp/nestjs-better-auth";
import { ProjectsService } from "./projects.service";
import { CreateProjectDto, UpdateProjectDto } from "./dto/project.dto";
import {
  CreateColumnDto,
  UpdateColumnDto,
  ReorderColumnsDto,
  CreateTaskDto,
  UpdateTaskDto,
  MoveTaskDto,
} from "./dto/task.dto";

@Controller("productivity/projects")
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  // ── Projects ──────────────────────────────────────────────────────────────

  @Get()
  listProjects(@Session() session: UserSession) {
    return this.projectsService.findAllProjects(session.user.id);
  }

  @Post()
  createProject(@Session() session: UserSession, @Body() dto: CreateProjectDto) {
    return this.projectsService.createProject(session.user.id, dto);
  }

  @Get(":projectId")
  getProject(@Session() session: UserSession, @Param("projectId") projectId: string) {
    return this.projectsService.findProject(session.user.id, projectId);
  }

  @Patch(":projectId")
  updateProject(
    @Session() session: UserSession,
    @Param("projectId") projectId: string,
    @Body() dto: UpdateProjectDto,
  ) {
    return this.projectsService.updateProject(session.user.id, projectId, dto);
  }

  @Delete(":projectId")
  removeProject(@Session() session: UserSession, @Param("projectId") projectId: string) {
    return this.projectsService.removeProject(session.user.id, projectId);
  }

  // ── Columns ───────────────────────────────────────────────────────────────

  @Post(":projectId/columns")
  createColumn(
    @Session() session: UserSession,
    @Param("projectId") projectId: string,
    @Body() dto: CreateColumnDto,
  ) {
    return this.projectsService.createColumn(session.user.id, projectId, dto);
  }

  // NOTE: "reorder" must be declared before ":columnId" to avoid route conflict
  @Post(":projectId/columns/reorder")
  reorderColumns(
    @Session() session: UserSession,
    @Param("projectId") projectId: string,
    @Body() dto: ReorderColumnsDto,
  ) {
    return this.projectsService.reorderColumns(session.user.id, projectId, dto);
  }

  @Patch(":projectId/columns/:columnId")
  updateColumn(
    @Session() session: UserSession,
    @Param("projectId") projectId: string,
    @Param("columnId") columnId: string,
    @Body() dto: UpdateColumnDto,
  ) {
    return this.projectsService.updateColumn(session.user.id, projectId, columnId, dto);
  }

  @Delete(":projectId/columns/:columnId")
  removeColumn(
    @Session() session: UserSession,
    @Param("projectId") projectId: string,
    @Param("columnId") columnId: string,
  ) {
    return this.projectsService.removeColumn(session.user.id, projectId, columnId);
  }

  // ── Tasks ─────────────────────────────────────────────────────────────────

  @Post(":projectId/tasks")
  createTask(
    @Session() session: UserSession,
    @Param("projectId") projectId: string,
    @Body() dto: CreateTaskDto,
  ) {
    return this.projectsService.createTask(session.user.id, projectId, dto);
  }

  // NOTE: "tasks/:taskId/move" before "tasks/:taskId" avoids conflict
  @Patch(":projectId/tasks/:taskId/move")
  moveTask(
    @Session() session: UserSession,
    @Param("projectId") projectId: string,
    @Param("taskId") taskId: string,
    @Body() dto: MoveTaskDto,
  ) {
    return this.projectsService.moveTask(session.user.id, projectId, taskId, dto);
  }

  @Patch(":projectId/tasks/:taskId")
  updateTask(
    @Session() session: UserSession,
    @Param("projectId") projectId: string,
    @Param("taskId") taskId: string,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.projectsService.updateTask(session.user.id, projectId, taskId, dto);
  }

  @Delete(":projectId/tasks/:taskId")
  removeTask(
    @Session() session: UserSession,
    @Param("projectId") projectId: string,
    @Param("taskId") taskId: string,
  ) {
    return this.projectsService.removeTask(session.user.id, projectId, taskId);
  }
}
