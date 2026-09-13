import { IsBoolean, IsOptional, IsUUID, Matches } from 'class-validator'
import { REMINDER_TIME_RE } from './validators'

export class UpsertReminderDto {
  /** Omit or null for the daily summary reminder. */
  @IsOptional()
  @IsUUID()
  habitId?: string | null

  @Matches(REMINDER_TIME_RE, { message: 'reminderTime must be HH:mm' })
  reminderTime!: string

  @IsBoolean()
  isEnabled!: boolean
}
