import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// IndexedDB is not available in jsdom; an in-memory stand-in keeps draft logic testable.
vi.mock('idb-keyval', () => {
  const store = new Map<string, unknown>()
  return {
    get: vi.fn(async (k: string) => store.get(k)),
    set: vi.fn(async (k: string, v: unknown) => {
      store.set(k, v)
    }),
    del: vi.fn(async (k: string) => {
      store.delete(k)
    }),
    clear: vi.fn(async () => store.clear()),
    createStore: vi.fn(() => ({})),
    __store: store
  }
})

afterEach(() => cleanup())
