import { PartialType } from '@nestjs/mapped-types'
import { CreateHabitDto } from './create-habit.dto'

/** Every field optional; `userId`, `position`, `archivedAt` etc. are rejected by the whitelist. */
export class UpdateHabitDto extends PartialType(CreateHabitDto) {}
