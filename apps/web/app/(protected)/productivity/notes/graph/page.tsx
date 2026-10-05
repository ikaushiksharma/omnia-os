import type { Metadata } from 'next'
import { NoteGraph } from '@/components/productivity/notes/note-graph'

export const metadata: Metadata = { title: 'Note graph' }

export default function NoteGraphPage() {
  return <NoteGraph />
}
