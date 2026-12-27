import { expect, it } from 'vitest'
import { describeRule } from '../recurrence-picker'

it.each([
  [{ type: 'daily', interval: 1 }, 'Every day'],
  [{ type: 'weekly', interval: 1, daysOfWeek: [1, 4] }, 'Every week on Mon, Thu'],
  [{ type: 'monthly', interval: 1, dayOfMonth: 25 }, 'Every month on the 25th'],
  [{ type: 'monthly', interval: 2, dayOfMonth: 22 }, 'Every 2 months on the 22nd'],
  [{ type: 'monthly', interval: 1, dayOfMonth: 11 }, 'Every month on the 11th'],
  [{ type: 'monthly', interval: 1, dayOfMonth: 31 }, 'Every month on the 31st']
] as const)('%o reads "%s"', (rule, label) => {
  expect(describeRule({ ...rule } as never)).toBe(label)
})
