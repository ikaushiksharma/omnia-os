import { type HabitDay, habitsApi } from '@repo/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { habitKeys } from '../habits-keys'
import { useHabitLog } from '../use-habit-actions'
import { makeDay, makeHabit, makeItem } from './fixtures'

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

const D = '2026-09-16'
const habit = makeHabit()

function setup() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } }
  })
  qc.setQueryData(habitKeys.day(D, D), makeDay([makeItem(habit)]))
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  )
  const { result } = renderHook(() => useHabitLog(habit), { wrapper })
  const day = () => qc.getQueryData<HabitDay>(habitKeys.day(D, D))!
  return { qc, result, day }
}

afterEach(() => vi.restoreAllMocks())

describe('useHabitLog', () => {
  it('shows the check-in immediately, then adopts the server streak', async () => {
    let resolve!: (v: Awaited<ReturnType<typeof habitsApi.upsertLog>>) => void
    vi.spyOn(habitsApi, 'upsertLog').mockReturnValue(
      new Promise((r) => {
        resolve = r
      })
    )
    const { result, day } = setup()

    act(() =>
      result.current.mutate({
        date: D,
        today: D,
        action: { kind: 'set', input: { status: 'completed' } }
      })
    )
    await waitFor(() => expect(day().items[0]!.outcome).toBe('completed'))
    expect(day().summary).toEqual({ total: 1, done: 1, remaining: 0 })

    await act(async () => {
      resolve({
        log: {
          habitId: habit.id,
          date: D,
          status: 'completed',
          value: null,
          note: null,
          updatedAt: ''
        },
        outcome: 'completed',
        streak: { length: 4, unit: 'days' },
        weekly: null
      })
    })
    await waitFor(() => expect(day().items[0]!.streak.length).toBe(4))
  })

  it('rolls back only this habit/day when the save fails', async () => {
    vi.spyOn(habitsApi, 'upsertLog').mockRejectedValue(new Error('offline'))
    const { result, day } = setup()

    act(() =>
      result.current.mutate({
        date: D,
        today: D,
        action: { kind: 'set', input: { status: 'completed' } }
      })
    )
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(day().items[0]!.outcome).toBe('pending')
    expect(day().items[0]!.log).toBeNull()
  })

  it('sends rapid writes in order and ignores stale responses', async () => {
    const calls: number[] = []
    vi.spyOn(habitsApi, 'upsertLog').mockImplementation(async (_id, _date, input) => {
      calls.push(input.value as number)
      return {
        log: {
          habitId: habit.id,
          date: D,
          status: 'partial',
          value: input.value as number,
          note: null,
          updatedAt: ''
        },
        outcome: 'partial',
        streak: { length: 0, unit: 'days' },
        weekly: null
      }
    })
    const water = makeHabit({ id: 'h1', type: 'numeric', targetValue: 8, stepValue: 1 })
    const qc = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
    qc.setQueryData(habitKeys.day(D, D), makeDay([makeItem(water)]))
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    )
    const { result } = renderHook(() => useHabitLog(water), { wrapper })

    act(() => {
      for (const value of [1, 2, 3])
        result.current.mutate({ date: D, today: D, action: { kind: 'set', input: { value } } })
    })
    await waitFor(() => expect(calls).toEqual([1, 2, 3]))
    await waitFor(() =>
      expect(qc.getQueryData<HabitDay>(habitKeys.day(D, D))!.items[0]!.log?.value).toBe(3)
    )
  })
})
