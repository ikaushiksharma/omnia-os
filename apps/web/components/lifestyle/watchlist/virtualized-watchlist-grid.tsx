'use client'

import type { WatchlistItem } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Loader2, RotateCw } from 'lucide-react'
import type React from 'react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

/** Columns by container width; mirrors the CSS grid breakpoints */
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
  /** The last page request failed; stop auto-fetching and offer a retry. */
  isFetchNextPageError?: boolean
  onFetchNextPage: () => void
  renderItem: (item: WatchlistItem) => React.ReactNode
  /** Changes when something above the grid resizes, forcing a margin recompute. */
  layoutKey?: string
}

export function VirtualizedWatchlistGrid({
  items,
  hasNextPage,
  isFetchingNextPage,
  isFetchNextPageError = false,
  onFetchNextPage,
  renderItem,
  layoutKey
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

  // items.length and layoutKey are triggers, not inputs: anything that changes
  // the height of the toolbars above the grid moves its offset from the scroll
  // container, and a stale margin puts every row in the wrong place.
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentional recompute triggers
  useLayoutEffect(() => {
    computeScrollMargin()
  }, [computeScrollMargin, items.length, layoutKey])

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
    estimateSize: () => 460, // 2:3 poster + two-line footer; corrected by measureElement
    scrollMargin,
    overscan: 2,
    useFlushSync: false // avoid flushSync warnings in React 19
  })

  const virtualRows = rowVirtualizer.getVirtualItems()
  // Read during render rather than inside the effect: the virtualizer re-renders
  // on scroll without changing any of the effect's other inputs, so an effect
  // that only looked at rowCount/hasNextPage never fired again after the first
  // page and infinite scroll stalled.
  const lastRenderedIndex = virtualRows.at(-1)?.index ?? -1

  useEffect(() => {
    if (
      lastRenderedIndex >= rowCount &&
      hasNextPage &&
      !isFetchingNextPage &&
      !isFetchNextPageError
    ) {
      onFetchNextPage()
    }
  }, [
    lastRenderedIndex,
    rowCount,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    onFetchNextPage
  ])

  return (
    <div
      ref={containerRef}
      style={{ height: `${rowVirtualizer.getTotalSize()}px`, position: 'relative' }}
    >
      {virtualRows.map((virtualRow) => {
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
              isFetchNextPageError && !isFetchingNextPage ? (
                <div
                  role="alert"
                  className="flex flex-col items-center justify-center gap-2 py-8 text-center sm:flex-row sm:gap-3"
                >
                  <p className="text-sm text-muted-foreground">Couldn&apos;t load more titles.</p>
                  <Button variant="outline" size="sm" onClick={() => onFetchNextPage()}>
                    <RotateCw />
                    Try again
                  </Button>
                </div>
              ) : (
                <div role="status" className="flex items-center justify-center py-8">
                  <Loader2
                    className="size-5 animate-spin text-muted-foreground"
                    aria-label="Loading more titles"
                  />
                </div>
              )
            ) : (
              <div
                className="grid gap-3 sm:gap-4 pb-3"
                style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
              >
                {rowItems.map((item) => (
                  <div key={`${item.tmdbId}-${item.mediaType}`}>{renderItem(item)}</div>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
