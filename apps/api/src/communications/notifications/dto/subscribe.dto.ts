import { IsNotEmpty, IsOptional, IsString, IsUrl, Matches, MaxLength } from 'class-validator'
import { REMINDER_TIME_RE } from '../../../lifestyle/habits/dto/validators'

export class SubscribeDto {
  @IsUrl({ require_tld: false })
  @MaxLength(2048)
  endpoint!: string

  @IsString()
  @IsNotEmpty()
  p256dh!: string

  @IsString()
  @IsNotEmpty()
  auth!: string

  /** Optional convenience: also sets the daily summary reminder. */
  @IsOptional()
  @Matches(REMINDER_TIME_RE, { message: 'reminderTime must be HH:mm' })
  reminderTime?: string
}

export class EndpointDto {
  @IsUrl({ require_tld: false })
  @MaxLength(2048)
  endpoint!: string
}
