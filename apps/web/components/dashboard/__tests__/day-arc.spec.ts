import { describe, expect, it } from 'vitest'
import { currentStop, type DayStop, dayWindow, pointOn, skyPhase, untilLabel } from '../day-arc'

const HOUR = 3_600_000
const stop = (id: string, from: number, to: number): DayStop => ({
  id,
  title: id,
  start: from * HOUR,
  end: to * HOUR
})

describe('dayWindow', () => {
  it('runs from 6 to midnight and keeps times inside the arc', () => {
    const day = dayWindow(0, 12 * HOUR, [])
    expect(day.from).toBe(6)
    expect(day.share(15 * HOUR)).toBeCloseTo(0.5)
    expect(day.share(3 * HOUR)).toBe(0)
    expect(day.share(30 * HOUR)).toBe(1)
  })

  it('starts earlier when something is on before 6, or it is the middle of the night', () => {
    expect(dayWindow(0, 12 * HOUR, [stop('flight', 4.5, 7)]).from).toBe(4)
    expect(dayWindow(0, 1 * HOUR, []).from).toBe(1)
  })

  it('is not stretched by something that began yesterday', () => {
    const day = dayWindow(0, 9 * HOUR, [stop('night train', -3, 10)])
    expect(day.from).toBe(6)
    expect(day.share(-3 * HOUR)).toBe(0)
  })
})

describe('currentStop', () => {
  const stops = [stop('review', 16, 17), stop('standup', 9, 9.5), stop('lunch', 13, 14)]

  it('prefers what is on now, then what comes next, then nothing', () => {
    expect(currentStop(stops, 13.5 * HOUR)).toMatchObject({ running: true, stop: { id: 'lunch' } })
    expect(currentStop(stops, 10 * HOUR)).toMatchObject({ running: false, stop: { id: 'lunch' } })
    expect(currentStop(stops, 20 * HOUR)).toBeNull()
  })
})

describe('pointOn', () => {
  it('moves evenly in x, so an hour is the same width all day', () => {
    const arc = { from: [0, 100], bend: [200, 0], to: [400, 100] } as const
    expect(pointOn(arc, 0.25)[0]).toBeCloseTo(100)
    expect(pointOn(arc, 0.75)[0]).toBeCloseTo(300)
  })
})

describe('labels', () => {
  it('names the phase of the day and the time left', () => {
    expect([6, 12, 18, 23, 2].map(skyPhase)).toEqual(['dawn', 'day', 'dusk', 'night', 'night'])
    expect(untilLabel(25 * 60_000, 0)).toBe('in 25 min')
    expect(untilLabel(2 * HOUR, 0)).toBe('in 2h')
    expect(untilLabel(2.5 * HOUR, 0)).toBe('in 2h 30m')
  })
})
