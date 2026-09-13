import { isDayKey } from '@repo/core'
import { ValidatorConstraint, type ValidatorConstraintInterface } from 'class-validator'

@ValidatorConstraint({ name: 'isDayKey' })
export class IsDayKeyConstraint implements ValidatorConstraintInterface {
  validate(value: unknown) {
    return isDayKey(value)
  }
  defaultMessage() {
    return '$property must be a real date formatted YYYY-MM-DD'
  }
}

/**
 * Shape check only — weekday arrays (0–6) or a weekly count (1–7) or null. Whether the shape
 * matches `frequencyType` is checked by the service against the merged habit.
 */
@ValidatorConstraint({ name: 'isFrequencyValues' })
export class IsFrequencyValuesConstraint implements ValidatorConstraintInterface {
  validate(value: unknown) {
    if (value === null || value === undefined) return true
    if (typeof value === 'number') return Number.isInteger(value) && value >= 1 && value <= 7
    return (
      Array.isArray(value) &&
      value.length <= 7 &&
      value.every((n) => Number.isInteger(n) && n >= 0 && n <= 6)
    )
  }
  defaultMessage() {
    return 'frequencyValues must be weekdays 0-6, a weekly count 1-7, or null'
  }
}

export const REMINDER_TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/
