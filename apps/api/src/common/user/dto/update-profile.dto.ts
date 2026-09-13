import type { ValidatorConstraintInterface } from 'class-validator'
import { IsOptional, IsString, Length, Validate, ValidatorConstraint } from 'class-validator'
import { isValidTimeZone } from '../../utils/dates'

@ValidatorConstraint({ name: 'isTimeZone' })
class IsTimeZoneConstraint implements ValidatorConstraintInterface {
  validate(value: unknown) {
    return isValidTimeZone(value)
  }
  defaultMessage() {
    return 'timezone must be a valid IANA time zone (e.g. "Europe/Berlin")'
  }
}

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @Validate(IsTimeZoneConstraint)
  timezone?: string

  @IsOptional()
  @IsString()
  @Length(1, 80)
  name?: string
}
