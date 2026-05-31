'use client'

import { tasksApi, type CalendarTask } from '@repo/api-client'
import { useQuery } from '@tanstack/react-query'
import { CalendarDays } from 'lucide-react'
import { ProductivityCalendar } from '@/components/productivity/calendar'

export function CalendarView() {
  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['calendar-tasks'],
    queryFn: () => tasksApi.getCalendarTasks(),
    staleTime: 30_000
  })

  if (isLoading && tasks.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <CalendarDays className="h-8 w-8 opacity-30 animate-pulse" />
          <p className="text-sm">Loading calendar…</p>
        </div>
      </div>
    )
  }

  return <ProductivityCalendar tasks={tasks} />
}
