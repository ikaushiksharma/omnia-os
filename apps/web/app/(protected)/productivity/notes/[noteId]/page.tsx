import { NoteDetailView } from '@/components/productivity/notes/note-detail-view'

export default async function NoteDetailPage({
  params
}: {
  params: Promise<{ noteId: string }>
}) {
  const { noteId } = await params
  return <NoteDetailView noteId={Number(noteId)} />
}
