import { describe, expect, it } from 'vitest'
import {
  breakAfter,
  formatClock,
  msLeft,
  msRun,
  pauseTimer,
  resumeTimer,
  startTimer
} from '../timer-state'

const MIN = 60_000

describe('focus timer', () => {
  it('does not count paused time', () => {
    let timer = startTimer('work', 25, null, 0)
    timer = pauseTimer(timer, 10 * MIN)
    expect(msLeft(timer, 60 * MIN)).toBe(15 * MIN)
    expect(msRun(timer, 60 * MIN)).toBe(10 * MIN)

    timer = resumeTimer(timer, 60 * MIN)
    expect(timer.endsAt).toBe(75 * MIN)
    expect(msRun(timer, 65 * MIN)).toBe(15 * MIN)
  })

  it('never runs past its length, however late it is read', () => {
    const timer = startTimer('work', 25, null, 0)
    expect(msLeft(timer, 500 * MIN)).toBe(0)
    expect(msRun(timer, 500 * MIN)).toBe(25 * MIN)
  })

  it('gives a long break after every fourth session', () => {
    expect([1, 2, 3, 4, 5, 8].map(breakAfter)).toEqual([
      'short_break',
      'short_break',
      'short_break',
      'long_break',
      'short_break',
      'long_break'
    ])
  })

  it('shows the clock, including lengths over an hour', () => {
    expect(formatClock(25 * MIN)).toBe('25:00')
    expect(formatClock(59_400)).toBe('01:00')
    expect(formatClock(90 * MIN)).toBe('90:00')
    expect(formatClock(0)).toBe('00:00')
  })
})
