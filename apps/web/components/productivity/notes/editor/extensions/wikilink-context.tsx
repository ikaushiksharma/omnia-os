'use client'

import type { NoteRef } from '@repo/api-client'
import { createContext, useContext } from 'react'

export interface WikilinkContextValue {
  /** Current titles of linked notes; missing entries fall back to the stored label. */
  refs: Map<number, NoteRef>
  open(noteId: number, newTab: boolean): void
}

export const WikilinkContext = createContext<WikilinkContextValue>({
  refs: new Map(),
  open: () => {}
})

export const useWikilinkContext = () => useContext(WikilinkContext)
