import { dayStartIn, isValidTimeZone, localHourFor, resolveTimeZone, todayFor } from './dates'

describe('todayFor / localHourFor', () => {
  // 2026-03-08T06:30Z — the US spring-forward morning.
  const instant = new Date('2026-03-08T06:30:00Z')

  it("returns the user's wall-clock date, not the server's", () => {
    expect(todayFor('America/Los_Angeles', instant)).toBe('2026-03-07')
    expect(todayFor('UTC', instant)).toBe('2026-03-08')
    expect(todayFor('Asia/Kolkata', new Date('2026-09-13T20:00:00Z'))).toBe('2026-09-14')
    expect(todayFor('Pacific/Kiritimati', new Date('2026-09-13T11:00:00Z'))).toBe('2026-09-14')
  })

  it('returns the local hour on the hour', () => {
    expect(localHourFor('America/Los_Angeles', instant)).toBe('22:00')
    expect(localHourFor('Asia/Kolkata', new Date('2026-09-14T14:45:00Z'))).toBe('20:00')
    expect(localHourFor('UTC', new Date('2026-09-14T00:10:00Z'))).toBe('00:00')
  })

  it('falls back to UTC for unknown or missing zones', () => {
    expect(isValidTimeZone('Europe/Berlin')).toBe(true)
    expect(isValidTimeZone('Mars/Olympus')).toBe(false)
    expect(isValidTimeZone(undefined)).toBe(false)
    expect(resolveTimeZone(null)).toBe('UTC')
    expect(todayFor('Mars/Olympus', instant)).toBe('2026-03-08')
  })
})

describe('dayStartIn', () => {
  it('gives the instant the day begins in the zone', () => {
    expect(dayStartIn('Asia/Kolkata', '2026-12-26').toISOString()).toBe('2026-12-25T18:30:00.000Z')
    expect(dayStartIn('UTC', '2026-12-26').toISOString()).toBe('2026-12-26T00:00:00.000Z')
  })

  it('is right on both daylight-saving changeover days', () => {
    expect(dayStartIn('America/New_York', '2026-03-08').toISOString()).toBe(
      '2026-03-08T05:00:00.000Z'
    )
    expect(dayStartIn('America/New_York', '2026-03-09').toISOString()).toBe(
      '2026-03-09T04:00:00.000Z'
    )
    expect(dayStartIn('America/New_York', '2026-11-01').toISOString()).toBe(
      '2026-11-01T04:00:00.000Z'
    )
  })
})
