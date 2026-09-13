import { NoteEditorPage } from '@/components/productivity/notes/note-editor-page'

export default async function NotePage({ params }: { params: Promise<{ noteId: string }> }) {
  const { noteId } = await params
  return <NoteEditorPage noteId={Number(noteId)} />
}
