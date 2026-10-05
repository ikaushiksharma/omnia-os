import { Suspense } from 'react'
import { WatchlistView } from '@/components/lifestyle/watchlist/watchlist-view'

export default function WatchlistPage() {
  // The view reads ?section= from the URL, which needs a Suspense boundary.
  return (
    <Suspense>
      <WatchlistView />
    </Suspense>
  )
}
