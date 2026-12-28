'use client'

import { dashboardApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { useQuery } from '@tanstack/react-query'

/** The day in a sentence or two. Its height is reserved, so nothing below moves when it lands. */
export function Briefing({ today }: { today: string | null }) {
  const { data, isPending, refetch } = useQuery({
    queryKey: ['briefing', today],
    queryFn: dashboardApi.getBriefing,
    enabled: today !== null,
    staleTime: 5 * 60_000
  })

  return (
    <div className="min-h-12 max-w-[52ch] text-[15px] leading-6 text-pretty opacity-85">
      {isPending ? (
        <span className="sr-only">Loading your briefing</span>
      ) : data ? (
        <p className="animate-rise">{data.summary}</p>
      ) : (
        <p>
          Couldn't load your briefing.{' '}
          <Button
            variant="link"
            size="sm"
            className="h-auto p-0 text-current underline"
            onClick={() => refetch()}
          >
            Try again
          </Button>
        </p>
      )}
    </div>
  )
}
