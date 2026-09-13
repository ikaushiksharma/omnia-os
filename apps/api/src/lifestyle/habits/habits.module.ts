import { Module } from '@nestjs/common'
import { HabitLogsService } from './habit-logs.service'
import { HabitRemindersService } from './habit-reminders.service'
import { HabitsController } from './habits.controller'
import { HabitsService } from './habits.service'

@Module({
  controllers: [HabitsController],
  providers: [HabitsService, HabitLogsService, HabitRemindersService],
  exports: [HabitsService, HabitLogsService, HabitRemindersService]
})
export class HabitsModule {}
