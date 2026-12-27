import { focusApi } from '@repo/api-client'
import { useQuery } from '@tanstack/react-query'
import { useToday } from '@/lib/hooks/use-today'

export function useFocusOverview() {
  const today = useToday()
  return useQuery({
    queryKey: ['focus', today],
    queryFn: () => focusApi.getOverview(today as string),
    enabled: today !== null
  })
}
