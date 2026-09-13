import type { Metadata } from 'next'
import { NoteGraph } from '@/components/productivity/notes/note-graph'

export const metadata: Metadata = { title: 'Note graph | Omnia OS' }

export default function NoteGraphPage() {
  return <NoteGraph />
}
