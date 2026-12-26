import type { TaskWithProject } from '@repo/api-client'
import { describe, expect, it } from 'vitest'
import { groupByDue, splitDay } from '../task-views'

const today = '2026-12-26'
const task = (id: string, fields: Partial<TaskWithProject> = {}) =>
  ({
    id,
    dueDate: null,
    dueTime: null,
    myDayDate: null,
    completedAt: null,
    dayOrder: 0,
    ...fields
  }) as TaskWithProject
const at = (day: string) => new Date(`${day}T00:30:00`).toISOString()
const due = (day: string) => `${day}T00:00:00.000Z`
const ids = (tasks: TaskWithProject[]) => tasks.map((t) => t.id)

describe('splitDay', () => {
  it('puts every task in exactly one list', () => {
    const { planned, leftOver, toPlan } = splitDay(
      [
        task('later', { dueDate: due('2026-12-30') }),
        task('second', { myDayDate: at(today), dayOrder: 1 }),
        task('first', { myDayDate: at(today), dueDate: due('2026-12-01') }),
        task('yesterday', { myDayDate: at('2026-12-25') }),
        task('overdue', { dueDate: due('2026-12-20') }),
        task('undated'),
        task('due-today', { dueDate: due(today) })
      ],
      today
    )
    expect(ids(planned)).toEqual(['first', 'second'])
    expect(ids(leftOver)).toEqual(['overdue', 'yesterday'])
    expect(ids(toPlan)).toEqual(['due-today', 'later', 'undated'])
  })
})

describe('groupByDue', () => {
  it('orders groups by date and leaves undated tasks out', () => {
    const groups = groupByDue(
      [
        task('far', { dueDate: due('2027-02-01') }),
        task('none'),
        task('tomorrow', { dueDate: due('2026-12-27') }),
        task('evening', { dueDate: due(today), dueTime: '18:00' }),
        task('morning', { dueDate: due(today), dueTime: '08:00' }),
        task('old', { dueDate: due('2026-12-01') })
      ],
      today
    )
    expect(groups.map((g) => g.label)).toEqual(['Overdue', 'Today', 'Tomorrow', 'Later'])
    expect(ids(groups[1]?.tasks ?? [])).toEqual(['morning', 'evening'])
  })
})
