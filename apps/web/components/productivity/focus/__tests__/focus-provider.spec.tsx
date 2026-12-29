import { focusApi } from '@repo/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { FocusProvider, timerKey, useFocus } from '../focus-provider'
import { pauseTimer, startTimer } from '../timer-state'

vi.mock('@/components/productivity/todo/use-tasks', () => ({
  useOpenTasks: () => ({ data: [] }),
  useCompleteTasks: () => vi.fn()
}))
vi.mock('../alerts', () => ({ everySecond: () => () => {}, playChime: vi.fn() }))

function mount(userId: string) {
  const client = new QueryClient({ defaultOptions: { mutations: { retryDelay: 0 } } })
  const view = renderHook(useFocus, {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>
        <FocusProvider userId={userId}>{children}</FocusProvider>
      </QueryClientProvider>
    )
  })
  return { ...view, client }
}

beforeEach(() => {
  const entries: Record<string, string> = {}
  vi.stubGlobal(
    'localStorage',
    Object.assign(entries, {
      getItem: (key: string) => entries[key] ?? null,
      setItem: (key: string, value: string) => {
        entries[key] = value
      },
      removeItem: (key: string) => {
        delete entries[key]
      }
    })
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('replays a failed completion only for its owner and retires an already-saved ID', async () => {
  const log = vi.spyOn(focusApi, 'logSession').mockRejectedValue(new Error('Lost response'))
  const habit = { type: 'habit', id: 'read', title: 'Read' } as const
  const timer = startTimer('work', 37, habit, Date.now() - 37 * 60_000)
  localStorage.setItem(timerKey('alice'), JSON.stringify(timer))
  const first = mount('alice')
  await waitFor(() => expect(log).toHaveBeenCalled())
  await waitFor(() => expect(first.client.isMutating()).toBe(0))
  expect(first.result.current.timer?.phase).toBe('short_break')
  const original = log.mock.calls[0]?.[0]
  expect(original).toMatchObject({
    id: timer.id,
    completed: true,
    durationSeconds: 2220,
    habitId: 'read'
  })
  first.unmount()

  log.mockClear().mockResolvedValue({ saved: false })
  const other = mount('bob')
  expect(other.client.isMutating()).toBe(0)
  expect(log).not.toHaveBeenCalled()
  other.unmount()
  const restored = mount('alice')
  await waitFor(() => expect(log).toHaveBeenCalledWith(original))
  await waitFor(() => expect(restored.client.isMutating()).toBe(0))
  expect(restored.result.current.rounds).toBe(1)
  restored.unmount()
  const again = mount('alice')
  expect(again.client.isMutating()).toBe(0)
  expect(log).toHaveBeenCalledTimes(1)
})

it('keeps stopped sessions through a reload before the request finishes', async () => {
  const log = vi.spyOn(focusApi, 'logSession').mockImplementation(() => new Promise(() => {}))
  const started = Date.now() - 600_000
  const timer = pauseTimer(startTimer('work', 20, null, started), started + 90_000)
  localStorage.setItem(timerKey('alice'), JSON.stringify(timer))
  const first = mount('alice')
  act(() => first.result.current.stop())
  expect(first.result.current.timer).toBeNull()
  await waitFor(() => expect(log).toHaveBeenCalledTimes(1))
  first.unmount()

  log.mockResolvedValue({ saved: true })
  const restored = mount('alice')
  await waitFor(() => expect(log).toHaveBeenCalledTimes(2))
  expect(log.mock.calls[1]?.[0]).toEqual(log.mock.calls[0]?.[0])
  expect(log.mock.calls[1]?.[0]).toMatchObject({ completed: false, durationSeconds: 90 })
  expect(restored.result.current.timer).toBeNull()
})
