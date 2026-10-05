import { Skeleton } from '@repo/ui/components/skeleton'

export default function HabitTrackerLoading() {
  return (
    <div
      className="mx-auto grid w-full max-w-3xl gap-4 px-4 py-6 sm:px-6 lg:px-8"
      role="status"
      aria-busy
    >
      <span className="sr-only">Loading habits</span>
      <Skeleton className="h-10 w-40" />
      <Skeleton className="h-10 w-full sm:w-72" />
      <Skeleton className="h-16 w-full rounded-xl" />
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-[62px] w-full rounded-xl" />
      ))}
    </div>
  )
}
