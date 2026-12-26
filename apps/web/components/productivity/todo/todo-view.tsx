'use client'

import { PageHeader } from '@repo/ui/components/page-header'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@repo/ui/components/tabs'
import { CalendarRange, LayoutGrid, ListTodo, Sun } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { AllTasksView } from './all-tasks-view'
import { EisenhowerMatrix } from './eisenhower-matrix'
import { MyDayView } from './my-day-view'
import { TaskListProvider } from './task-list-context'

const VIEWS = [
  { id: 'my-day', label: 'My Day', Icon: Sun, description: null },
  {
    id: 'upcoming',
    label: 'Upcoming',
    Icon: CalendarRange,
    description: 'Dated tasks, soonest first.'
  },
  {
    id: 'all',
    label: 'All',
    Icon: ListTodo,
    description: 'Every open task, personal and project.'
  },
  {
    id: 'matrix',
    label: 'Matrix',
    Icon: LayoutGrid,
    description: 'Sort open tasks by how urgent and important they are.'
  }
] as const

export function TodoView() {
  const router = useRouter()
  const pathname = usePathname()
  const requested = useSearchParams().get('view')
  const view = VIEWS.find((v) => v.id === requested) ?? VIEWS[0]

  return (
    <TaskListProvider>
      <Tabs
        value={view.id}
        onValueChange={(id) =>
          router.replace(id === 'my-day' ? pathname : `${pathname}?view=${id}`, { scroll: false })
        }
        className="min-h-full gap-0"
      >
        <PageHeader
          title="Tasks"
          description={
            view.description ??
            new Date().toLocaleDateString(undefined, {
              weekday: 'long',
              month: 'long',
              day: 'numeric'
            })
          }
        >
          <TabsList aria-label="Task views">
            {VIEWS.map(({ id, label, Icon }) => (
              <TabsTrigger key={id} value={id}>
                <Icon className="max-sm:hidden" aria-hidden />
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </PageHeader>
        <TabsContent value="my-day">
          <MyDayView />
        </TabsContent>
        <TabsContent value="upcoming">
          <AllTasksView upcoming />
        </TabsContent>
        <TabsContent value="all">
          <AllTasksView />
        </TabsContent>
        <TabsContent value="matrix">
          <EisenhowerMatrix />
        </TabsContent>
      </Tabs>
    </TaskListProvider>
  )
}
