import { ArgumentMetadata, BadRequestException, ValidationPipe } from '@nestjs/common'
import { CreateHabitDto } from './create-habit.dto'
import { UpdateHabitDto } from './update-habit.dto'
import { UpsertLogDto } from './upsert-log.dto'

// The same options as main.ts.
const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })
const body = (metatype: ArgumentMetadata['metatype']): ArgumentMetadata => ({
  type: 'body',
  metatype
})

async function rejects(metatype: ArgumentMetadata['metatype'], value: unknown) {
  await expect(pipe.transform(value, body(metatype))).rejects.toBeInstanceOf(BadRequestException)
}

describe('habit DTO validation', () => {
  const valid = { name: 'Read', type: 'numeric', targetValue: 20, frequencyType: 'daily' }

  it('accepts a well-formed habit', async () => {
    await expect(pipe.transform(valid, body(CreateHabitDto))).resolves.toBeTruthy()
    await expect(
      pipe.transform(
        {
          name: 'Gym',
          type: 'boolean',
          frequencyType: 'specific_days',
          frequencyValues: [1, 3, 5],
          reminder: { reminderTime: '07:30', isEnabled: true }
        },
        body(CreateHabitDto)
      )
    ).resolves.toBeTruthy()
  })

  it('rejects ownership and bookkeeping fields on update (the old `any` body allowed these)', async () => {
    await rejects(UpdateHabitDto, { userId: 'someone-else' })
    await rejects(UpdateHabitDto, { createdAt: '1970-01-01' })
    await rejects(UpdateHabitDto, { logs: { create: [] } })
  })

  it('rejects unknown enum values', async () => {
    await rejects(CreateHabitDto, { ...valid, type: 'counter' })
    await rejects(CreateHabitDto, { ...valid, frequencyType: 'monthly' })
    await rejects(CreateHabitDto, { ...valid, timeOfDay: 'midnight' })
  })

  it('rejects malformed frequency values and dates', async () => {
    await rejects(CreateHabitDto, { ...valid, frequencyValues: [7] })
    await rejects(CreateHabitDto, { ...valid, frequencyValues: 9 })
    await rejects(CreateHabitDto, { ...valid, startDate: '2026-02-30' })
    await rejects(CreateHabitDto, {
      ...valid,
      reminder: { reminderTime: '25:00', isEnabled: true }
    })
  })

  it('only lets clients send completed/skipped/missed — partial is derived', async () => {
    await expect(pipe.transform({ status: 'skipped' }, body(UpsertLogDto))).resolves.toBeTruthy()
    await rejects(UpsertLogDto, { status: 'partial' })
    await rejects(UpsertLogDto, { status: 'failed' })
    await rejects(UpsertLogDto, { value: -1 })
  })
})
