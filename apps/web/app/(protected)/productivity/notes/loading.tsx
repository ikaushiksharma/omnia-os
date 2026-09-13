import { Skeleton } from '@repo/ui/components/skeleton'

export default function NotesLoading() {
  return (
    <div className="flex h-full" role="status" aria-busy>
      <span className="sr-only">Loading notes…</span>
      <div className="hidden w-60 shrink-0 gap-2 border-r border-glass-border p-3 lg:grid lg:content-start">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-8 rounded-lg" />
        ))}
      </div>
      <div className="grid w-full content-start gap-2 border-r border-glass-border p-3 md:w-80">
        <Skeleton className="h-9 rounded-lg" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-[72px] rounded-xl" />
        ))}
      </div>
    </div>
  )
}
