'use client'

import { cn } from '@repo/ui/lib/utils'
import { type CSSProperties, type ReactNode, useId, useState } from 'react'
import { axisTicks, linePath, segments, type XY } from '@/lib/area-path'
import { useSize } from '@/lib/hooks/use-size'
import { formatDayLabel } from './shared'

const PAD = { top: 10, right: 34, bottom: 28, left: 44 }

export interface TrendPoint {
  date: string
  /** Null leaves a gap in the line. */
  value: number | null
}

/** Newer browsers animate `d` as a style; the attribute draws the same line in the others. */
const shape = (d: string) => ({ d, style: { d: `path("${d}")` } as CSSProperties })

/**
 * Values over days: one line with a wash under it. It draws itself once and then bends to new
 * values. Hover, touch or the arrow keys read out a day.
 */
export function AreaTrend({
  points,
  color,
  label,
  tooltip,
  ticks: fixedTicks,
  formatTick = String,
  average = 0,
  className
}: {
  points: TrendPoint[]
  color: string
  label: string
  tooltip: (index: number) => ReactNode
  /** Defaults to whole steps up to the highest value. */
  ticks?: number[]
  formatTick?: (value: number) => string
  /** Drawn as a reference line when above zero. */
  average?: number
  className?: string
}) {
  const [box, { width, height }] = useSize<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)
  const fill = useId()

  const last = points.length - 1
  const ticks = fixedTicks ?? axisTicks(Math.max(0, ...points.map((p) => p.value ?? 0)))
  const top = ticks.at(-1) || 1
  const base = height - PAD.bottom
  const x = (i: number) => PAD.left + (last > 0 ? i / last : 0.5) * (width - PAD.left - PAD.right)
  const y = (value: number) => base - (value / top) * (base - PAD.top)

  const runs = segments(
    points.map((p, i): XY | null => (p.value === null ? null : [x(i), y(p.value)]))
  )
  const line = runs.map(linePath).join('')
  const area = runs
    .map(
      (run) =>
        `${linePath(run)}L${run.at(-1)?.[0].toFixed(1)} ${base}L${run[0]?.[0].toFixed(1)} ${base}Z`
    )
    .join('')

  // Roughly six dates whatever the range, so they never collide.
  const every = Math.max(1, Math.ceil(points.length / 6))
  const index = active === null ? null : Math.min(active, last)
  const point = index === null ? undefined : points[index]

  const pick = (clientX: number) => {
    const left = box.current?.getBoundingClientRect().left ?? 0
    const share = (clientX - left - PAD.left) / (width - PAD.left - PAD.right)
    setActive(Math.max(0, Math.min(last, Math.round(share * last))))
  }

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would announce a form
    <div
      ref={box}
      role="group"
      aria-label={`${label}. Use the left and right arrow keys to read each day.`}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: arrow keys move through the days
      tabIndex={0}
      onPointerMove={(e) => pick(e.clientX)}
      onPointerDown={(e) => pick(e.clientX)}
      onPointerLeave={() => setActive(null)}
      onBlur={() => setActive(null)}
      onKeyDown={(e) => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
        if (!step) return
        e.preventDefault()
        setActive((i) => Math.max(0, Math.min(last, i === null ? last : i + step)))
      }}
      className={cn(
        'relative h-[260px] w-full touch-pan-y rounded-lg text-xs text-muted-foreground tabular-nums outline-none select-none focus-visible:ring-2 focus-visible:ring-ring',
        className
      )}
    >
      {width > 0 && last >= 0 && (
        <>
          <svg width={width} height={height} className="absolute inset-0" aria-hidden="true">
            {ticks.map((tick) => (
              <g key={tick}>
                <line
                  x1={PAD.left}
                  x2={width - PAD.right}
                  y1={y(tick)}
                  y2={y(tick)}
                  stroke="var(--border)"
                />
                <text
                  x={PAD.left - 10}
                  y={y(tick)}
                  dy="0.32em"
                  textAnchor="end"
                  fill="currentColor"
                >
                  {formatTick(tick)}
                </text>
              </g>
            ))}
            {points.map((p, i) =>
              i % every === 0 ? (
                <text key={p.date} x={x(i)} y={height - 8} textAnchor="middle" fill="currentColor">
                  {formatDayLabel(p.date)}
                </text>
              ) : null
            )}
            {average > 0 && (
              <g>
                <line
                  x1={PAD.left}
                  x2={width - PAD.right}
                  y1={y(average)}
                  y2={y(average)}
                  stroke="var(--viz-muted)"
                  strokeDasharray="3 4"
                />
                <text x={width - PAD.right + 6} y={y(average)} dy="0.32em" fill="currentColor">
                  avg
                </text>
              </g>
            )}
          </svg>

          {/* A new range is a new drawing; a new metric over the same days bends the old one. */}
          <svg
            key={points.length}
            width={width}
            height={height}
            className="ui-draw-chart absolute inset-0"
            aria-hidden="true"
          >
            <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.28} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
            <path {...shape(area)} fill={`url(#${fill})`} />
            <path
              {...shape(line)}
              fill="none"
              stroke={color}
              strokeWidth={2.25}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          {index !== null && point && (
            <>
              <span
                aria-hidden
                className="pointer-events-none absolute left-0 w-px bg-foreground/15"
                style={{
                  top: PAD.top,
                  height: base - PAD.top,
                  transform: `translateX(${x(index)}px)`
                }}
              />
              {point.value !== null && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute -top-[5px] -left-[5px] size-2.5 rounded-full border-2 border-card"
                  style={{
                    backgroundColor: color,
                    transform: `translate(${x(index)}px, ${y(point.value)}px)`
                  }}
                />
              )}
              <div
                role="status"
                className="pointer-events-none absolute top-0 left-0 z-10 rounded-lg border bg-popover px-3 py-2 whitespace-nowrap text-popover-foreground shadow-md"
                style={{
                  // Sits on the side with room.
                  transform: `translate(${x(index)}px, ${PAD.top}px) translateX(${
                    x(index) > width / 2 ? 'calc(-100% - 12px)' : '12px'
                  })`
                }}
              >
                <p className="mb-1 font-medium">{formatDayLabel(point.date)}</p>
                {tooltip(index)}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
