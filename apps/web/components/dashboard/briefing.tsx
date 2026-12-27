'use client'

import { dashboardApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Skeleton } from '@repo/ui/components/skeleton'
import { useQuery } from '@tanstack/react-query'
import { Sparkles } from 'lucide-react'

export function Briefing({ today }: { today: string | null }) {
  const { data, isPending, refetch } = useQuery({
    queryKey: ['briefing', today],
    queryFn: dashboardApi.getBriefing,
    enabled: today !== null,
    staleTime: 5 * 60_000
  })

  return (
    <section
      aria-label="Briefing"
      className="flex items-start gap-3 rounded-2xl border bg-card px-5 py-4 shadow-xs"
    >
      <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
      {isPending ? (
        <Skeleton className="h-5 w-2/3" />
      ) : data ? (
        <p className="max-w-[80ch] text-sm leading-relaxed">{data.summary}</p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Couldn't load your briefing.{' '}
          <Button variant="link" size="sm" className="h-auto p-0" onClick={() => refetch()}>
            Try again
          </Button>
        </p>
      )}
    </section>
  )
}
