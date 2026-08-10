'use client'

import type { WatchItemStatus, WatchlistItem } from '@repo/api-client'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Loader2 } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { MediaCard } from './media-card'

/** Columns by container width — mirrors the CSS grid breakpoints */
function getColCount(width: number): number {
  if (width >= 1280) return 5
  if (width >= 768) return 4
  if (width >= 640) return 3
  return 2
}

interface Props {
  items: WatchlistItem[]
  hasNextPage: boolean
  isFetchingNextPage: boolean
  onFetchNextPage: () => void
  onRemove: (tmdbId: number, mediaType: string) => void
  onSetStatus: (tmdbId: number, mediaType: string, status: WatchItemStatus) => void
  isMutatingKey: (key: string) => boolean | undefined
}

export function VirtualizedWatchlistGrid({
  items,
  hasNextPage,
  isFetchingNextPage,
  onFetchNextPage,
  onRemove,
  onSetStatus,
  isMutatingKey
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  // Use state so that finding the scroll container triggers a re-render and
  // the virtualizer picks up its scroll events from the start.
  const [scrollEl, setScrollEl] = useState<HTMLElement | null>(null)
  const [cols, setCols] = useState(2)
  const [scrollMargin, setScrollMargin] = useState(0)

  // Walk up the DOM once to find the layout's overflow-auto scroll container.
  useLayoutEffect(() => {
    let el: Element | null = containerRef.current?.parentElement ?? null
    while (el) {
      const oy = window.getComputedStyle(el).overflowY
      if (oy === 'auto' || oy === 'scroll') {
        setScrollEl(el as HTMLElement)
        break
      }
      el = el.parentElement
    }
  }, [])

  // Compute scrollMargin = how far the grid container is from the scroll
  // container's top edge (accounting for current scroll position). This lets
  // the virtualizer know which rows are actually in the viewport.
  const computeScrollMargin = useCallback(() => {
    if (!containerRef.current || !scrollEl) return
    const cr = containerRef.current.getBoundingClientRect()
    const sr = scrollEl.getBoundingClientRect()
    const margin = Math.round(cr.top - sr.top + scrollEl.scrollTop)
    setScrollMargin((prev) => (prev !== margin ? margin : prev))
  }, [scrollEl])

  useLayoutEffect(() => {
    computeScrollMargin()
  }, [computeScrollMargin, items.length]) // Recalculate when filter bar appears

  useEffect(() => {
    if (!scrollEl) return
    const obs = new ResizeObserver(computeScrollMargin)
    obs.observe(scrollEl)
    obs.observe(document.documentElement)
    return () => obs.disconnect()
  }, [scrollEl, computeScrollMargin])

  // Responsive column count via ResizeObserver on the grid container.
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const obs = new ResizeObserver(([entry]) => {
      if (entry) setCols(getColCount(entry.contentRect.width))
    })
    obs.observe(el)
    setCols(getColCount(el.getBoundingClientRect().width))
    return () => obs.disconnect()
  }, [])

  const rowCount = Math.ceil(items.length / cols)
  // Add a virtual loading row when there is a next page to fetch.
  const virtualRowCount = hasNextPage ? rowCount + 1 : rowCount

  const rowVirtualizer = useVirtualizer({
    count: virtualRowCount,
    getScrollElement: () => scrollEl,
    estimateSize: () => 435, // 2:3 poster + single-line footer; corrected by measureElement
    scrollMargin,
    overscan: 2,
    useFlushSync: false // avoid flushSync warnings in React 19
  })

  // Trigger the next page fetch when the loading-row sentinel becomes visible.
  useEffect(() => {
    const virtualItems = rowVirtualizer.getVirtualItems()
    const last = virtualItems.at(-1)
    if (last && last.index >= rowCount && hasNextPage && !isFetchingNextPage) {
      onFetchNextPage()
    }
  }, [rowCount, hasNextPage, isFetchingNextPage, onFetchNextPage])

  return (
    <div
      ref={containerRef}
      style={{ height: `${rowVirtualizer.getTotalSize()}px`, position: 'relative' }}
    >
      {rowVirtualizer.getVirtualItems().map((virtualRow) => {
        const isLoadingRow = virtualRow.index >= rowCount
        const rowItems = items.slice(virtualRow.index * cols, (virtualRow.index + 1) * cols)

        return (
          <div
            key={virtualRow.key}
            data-index={virtualRow.index}
            ref={rowVirtualizer.measureElement}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              transform: `translateY(${virtualRow.start - scrollMargin}px)`
            }}
          >
            {isLoadingRow ? (
              <div className="flex justify-center items-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div
                className="grid gap-3 sm:gap-4 pb-3"
                style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
              >
                {rowItems.map((item) => (
                  <MediaCard
                    key={`${item.tmdbId}-${item.mediaType}`}
                    item={{
                      id: item.tmdbId,
                      mediaType: item.mediaType,
                      title: item.title,
                      overview: item.overview,
                      posterUrl: item.posterUrl,
                      releaseDate: item.releaseDate,
                      voteAverage: item.voteAverage
                    }}
                    inWatchlist={true}
                    status={item.status}
                    onRemove={() => onRemove(item.tmdbId, item.mediaType)}
                    onSetStatus={(status) => onSetStatus(item.tmdbId, item.mediaType, status)}
                    isPending={!!isMutatingKey(`${item.tmdbId}-${item.mediaType}`)}
                  />
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
