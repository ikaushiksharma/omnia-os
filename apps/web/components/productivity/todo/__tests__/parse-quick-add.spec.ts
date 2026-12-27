import { describe, expect, it } from 'vitest'
import { parseQuickAdd } from '../parse-quick-add'

const today = '2026-12-26' // a Saturday
const parse = (text: string) => parseQuickAdd(text, today)

describe('parseQuickAdd', () => {
  it('reads a day, a time and a priority off the end', () => {
    expect(parse('Pay rent tomorrow 6pm high')).toEqual({
      title: 'Pay rent',
      dueDate: '2026-12-27',
      dueTime: '18:00',
      priority: 'high',
      labels: []
    })
  })

  it.each([
    ['Call mum monday', '2026-12-28'],
    ['Call mum next saturday', '2027-01-02'],
    ['Call mum in 2 weeks', '2027-01-09'],
    ['Call mum 3 jan', '2027-01-03'],
    ['Call mum dec 31', '2026-12-31'],
    ['Call mum today', '2026-12-26']
  ])('%s is due %s', (text, dueDate) => {
    expect(parse(text)).toMatchObject({ title: 'Call mum', dueDate })
  })

  it.each([
    ['Gym at 12am', '00:00'],
    ['Gym 12pm', '12:00'],
    ['Gym 18:30', '18:30'],
    ['Gym 7:15 pm', '19:15']
  ])('%s is at %s, today', (text, dueTime) => {
    expect(parse(text)).toMatchObject({ title: 'Gym', dueTime, dueDate: today })
  })

  it.each([
    'Buy high chair',
    'Plan today with Sam',
    'Buy eggs 12',
    'Sit in the sun',
    'tomorrow',
    'Party 31 feb',
    'Shift 13pm'
  ])('leaves "%s" as typed', (text) => {
    expect(parse(text)).toEqual({ title: text, labels: [] })
  })

  it('collects labels in the order typed', () => {
    expect(parse('Fix tap #home #Urgent today')).toMatchObject({
      title: 'Fix tap',
      labels: ['home', 'Urgent'],
      dueDate: today
    })
  })
})
