import { pageGutter } from '@repo/ui/components/page-header'
import { Skeleton } from '@repo/ui/components/skeleton'
import { cn } from '@repo/ui/lib/utils'
import { TodayListSkeleton } from './today-list'

export function HabitTrackerSkeleton() {
  return (
    <div className={cn('grid gap-5 py-8', pageGutter)}>
      <Skeleton className="h-10 w-40" />
      <Skeleton className="h-10 w-72 max-w-full" />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="grid gap-4">
          <Skeleton className="h-32 rounded-2xl" />
          <TodayListSkeleton />
        </div>
        <Skeleton className="hidden h-72 rounded-2xl lg:block" />
      </div>
    </div>
  )
}
