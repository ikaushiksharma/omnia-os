import { describe, expect, it } from 'vitest'
import {
  addDaysKey,
  addMonthsKey,
  diffDaysKey,
  eachDayKey,
  endOfMonthKey,
  isDayKey,
  startOfWeekKey,
  toDayKey,
  weekdayOf
} from '../day-key'

describe('day keys', () => {
  it('validates real calendar dates only', () => {
    expect(isDayKey('2026-09-14')).toBe(true)
    expect(isDayKey('2028-02-29')).toBe(true)
    expect(isDayKey('2026-02-29')).toBe(false)
    expect(isDayKey('2026-13-01')).toBe(false)
    expect(isDayKey('banana')).toBe(false)
    expect(isDayKey(20260914)).toBe(false)
  })

  it('adds days across US DST transitions without skipping or repeating', () => {
    // 2026-03-08 spring forward and 2026-11-01 fall back in America/*
    expect(addDaysKey('2026-03-07', 1)).toBe('2026-03-08')
    expect(addDaysKey('2026-03-08', 1)).toBe('2026-03-09')
    expect(addDaysKey('2026-10-31', 1)).toBe('2026-11-01')
    expect(addDaysKey('2026-11-01', 1)).toBe('2026-11-02')
    expect(eachDayKey('2026-10-30', '2026-11-03')).toEqual([
      '2026-10-30',
      '2026-10-31',
      '2026-11-01',
      '2026-11-02',
      '2026-11-03'
    ])
  })

  it('handles month and year boundaries', () => {
    expect(addDaysKey('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDaysKey('2027-01-01', -1)).toBe('2026-12-31')
    expect(addDaysKey('2028-02-28', 1)).toBe('2028-02-29')
    expect(diffDaysKey('2027-01-01', '2026-12-31')).toBe(1)
    expect(diffDaysKey('2026-01-01', '2026-12-31')).toBe(-364)
    expect(addMonthsKey('2026-01-31', 1)).toBe('2026-02-28')
    expect(endOfMonthKey('2028-02-10')).toBe('2028-02-29')
  })

  it('computes weekdays and week starts', () => {
    expect(weekdayOf('2026-09-14')).toBe(1) // Monday
    expect(weekdayOf('2026-09-13')).toBe(0) // Sunday
    expect(startOfWeekKey('2026-09-13')).toBe('2026-09-07')
    expect(startOfWeekKey('2026-09-14')).toBe('2026-09-14')
    expect(startOfWeekKey('2026-09-13', 0)).toBe('2026-09-13')
  })

  it('returns an empty range when from > to', () => {
    expect(eachDayKey('2026-09-14', '2026-09-13')).toEqual([])
  })

  it('formats a Date in the local zone', () => {
    expect(toDayKey(new Date(2026, 8, 14, 23, 59))).toBe('2026-09-14')
  })
})
