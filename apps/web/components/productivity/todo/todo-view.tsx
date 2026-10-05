'use client'

import { Button } from '@repo/ui/components/button'
import { PageHeader } from '@repo/ui/components/page-header'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@repo/ui/components/tabs'
import { Inbox, LayoutGrid, Sun } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { AddFromBacklogSheet } from '@/components/productivity/todo/add-from-backlog-sheet'
import { EisenhowerMatrix } from '@/components/productivity/todo/eisenhower-matrix'
import { MyDayView } from '@/components/productivity/todo/my-day-view'

type View = 'my-day' | 'matrix'

function parseView(value: string | null): View {
  return value === 'matrix' ? 'matrix' : 'my-day'
}

export function TodoView() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const view = parseView(searchParams.get('view'))
  const [backlogOpen, setBacklogOpen] = useState(false)

  function setView(next: View) {
    const params = new URLSearchParams(searchParams.toString())
    if (next === 'my-day') params.delete('view')
    else params.set('view', next)
    const qs = params.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  const dateLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  })

  return (
    <Tabs value={view} onValueChange={(v) => setView(parseView(v))} className="min-h-full gap-0">
      <PageHeader
        title="Tasks"
        description={
          view === 'my-day' ? dateLabel : 'Sort open tasks by how urgent and important they are.'
        }
        actions={
          view === 'my-day' && (
            <Button variant="outline" size="sm" onClick={() => setBacklogOpen(true)}>
              <Inbox />
              Add from backlog
            </Button>
          )
        }
      >
        <TabsList aria-label="Task views">
          <TabsTrigger value="my-day">
            <Sun />
            My Day
          </TabsTrigger>
          <TabsTrigger value="matrix">
            <LayoutGrid />
            Priority matrix
          </TabsTrigger>
        </TabsList>
      </PageHeader>

      <TabsContent value="my-day">
        <MyDayView onOpenBacklog={() => setBacklogOpen(true)} />
      </TabsContent>
      <TabsContent value="matrix">
        <EisenhowerMatrix />
      </TabsContent>

      <AddFromBacklogSheet open={backlogOpen} onOpenChange={setBacklogOpen} />
    </Tabs>
  )
}
