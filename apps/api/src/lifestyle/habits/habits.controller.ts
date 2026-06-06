import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common'
import { Session, type UserSession } from '@thallesp/nestjs-better-auth'
import { HabitsService } from './habits.service'
import { CreateHabitDto } from './dto/create-habit.dto'
import { LogHabitDto } from './dto/log-habit.dto'

@Controller('lifestyle/habits')
export class HabitsController {
  constructor(private readonly habitsService: HabitsService) {}

  @Post()
  create(@Session() session: UserSession, @Body() createHabitDto: CreateHabitDto) {
    return this.habitsService.create(session.user.id, createHabitDto)
  }

  @Get()
  findAll(@Session() session: UserSession) {
    return this.habitsService.findAll(session.user.id)
  }

  @Get(':id')
  findOne(@Session() session: UserSession, @Param('id') id: string) {
    return this.habitsService.findOne(session.user.id, id)
  }

  @Patch(':id')
  update(@Session() session: UserSession, @Param('id') id: string, @Body() updateHabitDto: any) {
    return this.habitsService.update(session.user.id, id, updateHabitDto)
  }

  @Delete(':id')
  remove(@Session() session: UserSession, @Param('id') id: string) {
    return this.habitsService.remove(session.user.id, id)
  }

  @Post(':id/logs')
  logHabit(
    @Session() session: UserSession,
    @Param('id') id: string,
    @Body() logHabitDto: LogHabitDto
  ) {
    return this.habitsService.logHabit(session.user.id, id, logHabitDto)
  }
}
