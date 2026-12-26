import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query
} from '@nestjs/common'
import { Session, type UserSession } from '@thallesp/nestjs-better-auth'
import { CreateHabitDto } from './dto/create-habit.dto'
import { HabitIdsDto } from './dto/habit-ids.dto'
import {
  DayQueryDto,
  ListHabitsQueryDto,
  LogsQueryDto,
  RangeQueryDto
} from './dto/habit-queries.dto'
import { PauseHabitsDto } from './dto/pause-habits.dto'
import { UpsertReminderDto } from './dto/reminder.dto'
import { UpdateHabitDto } from './dto/update-habit.dto'
import { UpsertLogDto } from './dto/upsert-log.dto'
import { HabitLogsService } from './habit-logs.service'
import { HabitRemindersService } from './habit-reminders.service'
import { HabitsService } from './habits.service'

/**
 * Static segments (`day`, `logs`, `reminders`, `reorder`, `pause`, `resume`) are declared before
 * `:id` so they are never captured as an id.
 */
@Controller('lifestyle/habits')
export class HabitsController {
  constructor(
    private readonly habits: HabitsService,
    private readonly logs: HabitLogsService,
    private readonly reminders: HabitRemindersService
  ) {}

  @Get()
  list(@Session() session: UserSession, @Query() q: ListHabitsQueryDto) {
    return this.habits.list(session.user.id, q.includeArchived === 'true')
  }

  @Post()
  create(@Session() session: UserSession, @Body() dto: CreateHabitDto) {
    return this.habits.create(session.user.id, dto)
  }

  @Get('day')
  day(@Session() session: UserSession, @Query() q: DayQueryDto) {
    return this.habits.day(session.user.id, q)
  }

  @Get('logs')
  listLogs(@Session() session: UserSession, @Query() q: LogsQueryDto) {
    return this.logs.range(session.user.id, q)
  }

  @Get('reminders')
  listReminders(@Session() session: UserSession) {
    return this.reminders.list(session.user.id)
  }

  @Put('reminders')
  upsertReminder(@Session() session: UserSession, @Body() dto: UpsertReminderDto) {
    return this.reminders.upsert(session.user.id, dto.habitId ?? null, dto)
  }

  @Patch('reorder')
  reorder(@Session() session: UserSession, @Body() dto: HabitIdsDto) {
    return this.habits.reorder(session.user.id, dto.ids)
  }

  @Patch('pause')
  pause(@Session() session: UserSession, @Body() dto: PauseHabitsDto) {
    return this.habits.pause(session.user.id, dto)
  }

  @Patch('resume')
  resume(@Session() session: UserSession, @Body() dto: HabitIdsDto) {
    return this.habits.resume(session.user.id, dto.ids)
  }

  @Get(':id')
  findOne(@Session() session: UserSession, @Param('id', ParseUUIDPipe) id: string) {
    return this.habits.findOne(session.user.id, id)
  }

  @Patch(':id')
  update(
    @Session() session: UserSession,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateHabitDto
  ) {
    return this.habits.update(session.user.id, id, dto)
  }

  @Delete(':id')
  remove(@Session() session: UserSession, @Param('id', ParseUUIDPipe) id: string) {
    return this.habits.remove(session.user.id, id)
  }

  @Post(':id/archive')
  archive(@Session() session: UserSession, @Param('id', ParseUUIDPipe) id: string) {
    return this.habits.archive(session.user.id, id, true)
  }

  @Post(':id/unarchive')
  unarchive(@Session() session: UserSession, @Param('id', ParseUUIDPipe) id: string) {
    return this.habits.archive(session.user.id, id, false)
  }

  @Get(':id/stats')
  stats(
    @Session() session: UserSession,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() q: RangeQueryDto
  ) {
    return this.habits.stats(session.user.id, id, q)
  }

  @Put(':id/logs/:date')
  upsertLog(
    @Session() session: UserSession,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('date') date: string,
    @Body() dto: UpsertLogDto,
    @Query() q: DayQueryDto
  ) {
    return this.logs.upsert(session.user.id, id, date, dto, q.today)
  }

  @Delete(':id/logs/:date')
  removeLog(
    @Session() session: UserSession,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('date') date: string,
    @Query() q: DayQueryDto
  ) {
    return this.logs.remove(session.user.id, id, date, q.today)
  }
}
