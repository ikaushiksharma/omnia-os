import { Module } from '@nestjs/common'
import { HabitsModule } from '../../lifestyle/habits/habits.module'
import { FocusController } from './focus.controller'
import { FocusService } from './focus.service'

@Module({
  imports: [HabitsModule],
  controllers: [FocusController],
  providers: [FocusService]
})
export class FocusModule {}
