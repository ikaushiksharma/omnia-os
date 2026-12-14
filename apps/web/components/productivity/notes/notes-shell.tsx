'use client'

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from '@repo/ui/components/sheet'
import { cn } from '@repo/ui/lib/utils'
import { useParams, usePathname } from 'next/navigation'
import { useState } from 'react'
import { NotesList } from './notes-list'
import { NotesSidebar } from './notes-sidebar'

/**
 * Sidebar · list · editor. The list stays mounted while you move between notes (it lives in
 * the layout), so scroll position and search survive. On phones only one pane shows at a time.
 */
export function NotesShell({ children }: { children: React.ReactNode }) {
  const params = useParams<{ noteId?: string }>()
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const fullWidth = pathname.startsWith('/productivity/notes/graph')
  const noteOpen = Boolean(params.noteId)

  if (fullWidth) return <div className="h-full min-h-0">{children}</div>

  return (
    <div className="flex h-full min-h-0">
      <aside className="hidden w-60 shrink-0 border-r bg-surface-sunken xl:block">
        <NotesSidebar />
      </aside>
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="w-72 bg-background p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Notes navigation</SheetTitle>
            <SheetDescription>Folders, tags and views</SheetDescription>
          </SheetHeader>
          <NotesSidebar onNavigate={() => setSidebarOpen(false)} />
        </SheetContent>
      </Sheet>
      <section
        aria-label="Notes list"
        className={cn('min-h-0 w-full shrink-0 border-r lg:w-80', noteOpen && 'hidden lg:block')}
      >
        <NotesList onOpenSidebar={() => setSidebarOpen(true)} />
      </section>
      <section
        aria-label="Note editor"
        className={cn('min-h-0 min-w-0 flex-1 overflow-y-auto', !noteOpen && 'hidden lg:block')}
      >
        {children}
      </section>
    </div>
  )
}
