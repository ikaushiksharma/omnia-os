import { SESSION_ENDED } from '@repo/api-client'
import { useQueryClient } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import { clear, get, set } from 'idb-keyval'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { timerKey, useFocus } from '../productivity/focus/focus-provider'
import { WorkspaceProvider } from './workspace-provider'

const auth = vi.hoisted(() => ({ id: 'alice', pending: false }))
vi.mock('@/lib/auth-client', () => ({
  useSession: () => ({ data: { user: { id: auth.id } }, isPending: auth.pending })
}))
vi.mock('../productivity/todo/use-tasks', () => ({
  useOpenTasks: () => ({ data: [] }),
  useCompleteTasks: () => vi.fn()
}))

function Probe() {
  const client = useQueryClient()
  const { timer } = useFocus()
  return (
    <button type="button" onClick={() => client.setQueryData(['tasks'], 'private')}>
      {String(client.getQueryData(['tasks']) ?? 'empty')} {timer?.target?.title ?? 'idle'}
    </button>
  )
}
const view = () => (
  <WorkspaceProvider>
    <Probe />
  </WorkspaceProvider>
)
beforeEach(async () => {
  auth.id = 'alice'
  auth.pending = false
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k)
  })
  await clear()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

it('waits for identity and never restores unscoped data', async () => {
  auth.pending = true
  await set('reactQuery', { timestamp: Date.now() })
  localStorage.setItem('omnia:focus-timer', '{}')
  render(view())
  expect(screen.queryByRole('button')).toBeNull()
  expect(await get('reactQuery')).toBeUndefined()
  expect(localStorage.getItem('omnia:focus-timer')).toBeNull()
})

it('isolates the timer and query client when switching accounts', async () => {
  localStorage.setItem(
    timerKey('alice'),
    JSON.stringify({ endsAt: null, target: { title: 'Alice task' } })
  )
  const { rerender } = render(view())
  expect(await screen.findByText('empty Alice task')).toBeInTheDocument()
  act(() => screen.getByRole('button').click())
  rerender(view())
  expect(screen.getByText('private Alice task')).toBeInTheDocument()
  auth.id = 'bob'
  rerender(view())
  expect(screen.getByText('empty idle')).toBeInTheDocument()
  expect(localStorage.getItem(timerKey('alice'))).toBeNull()
})

it('clears this account on logout or a 401, including pending cache writes', async () => {
  const { rerender } = render(view())
  await waitFor(() => expect(get).toHaveBeenCalledWith('reactQuery:alice'))
  await set('reactQuery:alice', 'private')
  await set('reactQuery:bob', 'other')
  localStorage.setItem(timerKey('alice'), '{}')
  act(() => {
    screen.getByRole('button').click()
    window.dispatchEvent(new Event(SESSION_ENDED))
  })
  rerender(view())
  expect(screen.queryByRole('button')).toBeNull()
  expect(await get('reactQuery:alice')).toBeUndefined()
  expect(await get('reactQuery:bob')).toBe('other')
  expect(localStorage.getItem(timerKey('alice'))).toBeNull()
})
