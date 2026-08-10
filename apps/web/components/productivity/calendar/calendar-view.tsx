'use client'

import { calendarApi, tasksApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { ProductivityCalendar } from '@/components/productivity/calendar'

export function CalendarView() {
  const queryClient = useQueryClient()

  const { data: tasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: ['calendar-tasks'],
    queryFn: () => tasksApi.getCalendarTasks(),
    staleTime: 30_000
  })

  const { data: googleEvents = [] } = useQuery({
    queryKey: ['calendar-google-events'],
    queryFn: () => calendarApi.getEvents(),
    staleTime: 60_000
  })

  const { mutate: syncCalendar, isPending: isSyncing } = useMutation({
    mutationFn: () => calendarApi.syncEvents(),
    onSuccess: (data) => {
      toast.success(`Synced ${data.synced} Google Calendar events`)
      queryClient.invalidateQueries({ queryKey: ['calendar-google-events'] })
    },
    onError: () => toast.error('Calendar sync failed — ensure Google account is linked')
  })

  const isLoading = tasksLoading && tasks.length === 0

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <CalendarDays className="h-8 w-8 opacity-30 animate-pulse" />
          <p className="text-sm">Loading calendar…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-end px-4 pt-3 pb-1 gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => syncCalendar()}
          disabled={isSyncing}
          className="gap-1.5 text-xs"
        >
          <RefreshCw className={`size-3 ${isSyncing ? 'animate-spin' : ''}`} />
          Sync Google Calendar
        </Button>
      </div>
      <ProductivityCalendar tasks={tasks} googleEvents={googleEvents} />
    </div>
  )
}
