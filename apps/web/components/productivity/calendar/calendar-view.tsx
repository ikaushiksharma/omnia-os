'use client'

import { calendarApi, tasksApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { cn } from '@repo/ui/lib/utils'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { ProductivityCalendar } from '@/components/productivity/calendar'

export function CalendarView() {
  const queryClient = useQueryClient()

  const tasksQuery = useQuery({
    queryKey: ['calendar-tasks'],
    queryFn: () => tasksApi.getCalendarTasks(),
    staleTime: 30_000
  })

  const eventsQuery = useQuery({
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
    onError: () => toast.error('Calendar sync failed. Check that your Google account is linked.')
  })

  return (
    <ProductivityCalendar
      tasks={tasksQuery.data ?? []}
      googleEvents={eventsQuery.data ?? []}
      loading={tasksQuery.isLoading}
      tasksError={tasksQuery.isError}
      onRetryTasks={() => tasksQuery.refetch()}
      eventsError={eventsQuery.isError}
      onRetryEvents={() => eventsQuery.refetch()}
      headerActions={
        <Button variant="outline" size="sm" onClick={() => syncCalendar()} disabled={isSyncing}>
          <RefreshCw className={cn(isSyncing && 'animate-spin motion-reduce:animate-none')} />
          Sync Google
        </Button>
      }
    />
  )
}
