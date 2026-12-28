'use client'

import type { ActivityMetric } from '@repo/api-client'
import { ErrorState, EmptyState as UIEmptyState } from '@repo/ui/components/state'
import { cn } from '@repo/ui/lib/utils'
import { CheckCircle2, NotebookPen, Repeat2, Timer } from 'lucide-react'
import type React from 'react'

// ── Formatters ────────────────────────────────────────────────────────────────

/** 95 → "1h 35m". Minutes are the unit users think in for focus time. */
export function formatMinutes(total: number) {
  if (!total) return '0m'
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  if (!hours) return `${minutes}m`
  return minutes ? `${hours}h ${minutes}m` : `${hours}h`
}

/** Stat-tile values stay short: 1,284 / 12.9K / 1.4M. */
export function formatCompact(value: number) {
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  if (Math.abs(value) >= 10_000) return `${(value / 1000).toFixed(1)}K`
  return value.toLocaleString()
}

export function formatDayLabel(isoDate: string) {
  const [year, month, day] = isoDate.split('-').map(Number)
  const date = new Date(year ?? 2000, (month ?? 1) - 1, day ?? 1)
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

// ── Metric registry ───────────────────────────────────────────────────────────

export interface MetricConfig {
  key: ActivityMetric
  label: string
  /** Sentence-case noun for tooltips and axis descriptions. */
  unit: string
  icon: React.ElementType
  /** Categorical slot — fixed order, never cycled. */
  color: string
  href: string
  format: (value: number) => string
  /** Whether a rise is a good thing, for delta colouring. */
  upIsGood: boolean
}

export const METRICS: Record<ActivityMetric, MetricConfig> = {
  tasksCompleted: {
    key: 'tasksCompleted',
    label: 'Tasks done',
    unit: 'tasks',
    icon: CheckCircle2,
    color: 'var(--viz-1)',
    href: '/productivity/todo',
    format: formatCompact,
    upIsGood: true
  },
  focusMinutes: {
    key: 'focusMinutes',
    label: 'Focus time',
    unit: 'minutes',
    icon: Timer,
    color: 'var(--viz-2)',
    href: '/productivity/focus',
    format: formatMinutes,
    upIsGood: true
  },
  habitsCompleted: {
    key: 'habitsCompleted',
    label: 'Habits logged',
    unit: 'habits',
    icon: Repeat2,
    color: 'var(--viz-3)',
    href: '/lifestyle/habit-tracker',
    format: formatCompact,
    upIsGood: true
  },
  notesTouched: {
    key: 'notesTouched',
    label: 'Notes written',
    unit: 'notes',
    icon: NotebookPen,
    color: 'var(--viz-4)',
    href: '/productivity/notes',
    format: formatCompact,
    upIsGood: true
  }
}

export const METRIC_ORDER: ActivityMetric[] = [
  'tasksCompleted',
  'focusMinutes',
  'habitsCompleted',
  'notesTouched'
]

/** Priority is an ordered severity scale, so it gets one hue stepped low → high. */
export const PRIORITY_RAMP: Record<string, { label: string; color: string; step: number }> = {
  low: { label: 'Low', color: 'var(--viz-ord-1)', step: 1 },
  medium: { label: 'Medium', color: 'var(--viz-ord-2)', step: 2 },
  high: { label: 'High', color: 'var(--viz-ord-3)', step: 3 },
  urgent: { label: 'Urgent', color: 'var(--viz-ord-4)', step: 4 }
}

/** Status hues are reserved and always ship with an icon or a word beside them. */
export const STATUS_COLOR = {
  good: 'var(--viz-good)',
  warning: 'var(--viz-warning)',
  serious: 'var(--viz-serious)',
  critical: 'var(--viz-critical)'
} as const

// ── Layout primitives ─────────────────────────────────────────────────────────

export function DashCard({ className, children, ...props }: React.ComponentProps<'section'>) {
  return (
    <section
      className={cn(
        'relative flex min-w-0 flex-col rounded-2xl border bg-card shadow-card',
        className
      )}
      {...props}
    >
      {children}
    </section>
  )
}

export function CardHead({
  title,
  description,
  icon: Icon,
  action,
  className
}: {
  title: string
  description?: string
  icon?: React.ElementType
  action?: React.ReactNode
  className?: string
}) {
  return (
    <header
      className={cn(
        'flex flex-wrap items-start justify-between gap-x-3 gap-y-2 px-5 pt-5 pb-3',
        className
      )}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        {Icon && (
          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border bg-surface-sunken text-muted-foreground">
            <Icon className="size-4" aria-hidden />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold tracking-tight">{title}</h2>
          {description && (
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{description}</p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  )
}

// ── Sparkline ─────────────────────────────────────────────────────────────────

/**
 * A 2px trend line with a 10% wash beneath it. The tail is de-emphasised and
 * only the most recent stretch wears the series colour, so the eye lands on now.
 */
export function Sparkline({
  values,
  color,
  className,
  accentFrom = 0.7
}: {
  values: number[]
  color: string
  className?: string
  accentFrom?: number
}) {
  const width = 100
  const height = 28
  if (values.length < 2) {
    return <div className={cn('h-7 w-full', className)} aria-hidden />
  }

  const max = Math.max(...values, 1)
  const min = Math.min(...values, 0)
  const span = max - min || 1
  const stepX = width / (values.length - 1)

  const points = values.map((v, i) => {
    const x = i * stepX
    const y = height - 3 - ((v - min) / span) * (height - 6)
    return [x, y] as const
  })

  const line = points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`)
  const area = `${line.join(' ')} L${width} ${height} L0 ${height} Z`
  const splitIndex = Math.max(1, Math.floor(points.length * accentFrom))
  const accent = points
    .slice(splitIndex - 1)
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`)
    .join(' ')
  const last = points[points.length - 1]

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={cn('h-7 w-full overflow-visible', className)}
      aria-hidden
    >
      <title>Trend</title>
      <path d={area} fill={color} opacity={0.1} stroke="none" />
      <path
        d={line.join(' ')}
        fill="none"
        stroke="var(--viz-muted)"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={accent}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {/* A zero-length round-capped stroke, not a <circle> — the viewBox is
          stretched non-uniformly, which would squash a real circle into an oval. */}
      {last && (
        <path
          d={`M${last[0].toFixed(2)} ${last[1].toFixed(2)} L${last[0].toFixed(2)} ${last[1].toFixed(2)}`}
          stroke={color}
          strokeWidth={5}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  )
}

// ── Meter ─────────────────────────────────────────────────────────────────────

/** A single ratio against a limit. The track is a lighter step of the same ramp. */
export function Meter({
  value,
  max,
  color = 'var(--viz-ord-3)',
  track = 'var(--viz-seq-0)',
  className,
  label
}: {
  value: number
  max: number
  color?: string
  track?: string
  className?: string
  label?: string
}) {
  const ratio = max > 0 ? Math.min(1, value / max) : 0
  return (
    // biome-ignore lint/a11y/useSemanticElements: <meter> cannot be styled with the ramp track/fill this design needs
    <div
      className={cn('h-2 w-full overflow-hidden rounded-full', className)}
      style={{ backgroundColor: track }}
      role="meter"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-label={label}
    >
      <div
        className="ui-grow-x h-full rounded-full"
        style={{ '--ratio': ratio, backgroundColor: color } as React.CSSProperties}
      />
    </div>
  )
}

// ── Delta pill ────────────────────────────────────────────────────────────────

export function DeltaPill({
  percent,
  upIsGood = true,
  periodLabel
}: {
  percent: number
  upIsGood?: boolean
  periodLabel: string
}) {
  const flat = percent === 0
  const good = upIsGood ? percent > 0 : percent < 0
  const sign = percent > 0 ? '+' : ''

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-xs font-medium tabular-nums',
        flat && 'bg-muted text-muted-foreground',
        !flat && good && 'bg-[color-mix(in_srgb,var(--viz-good)_14%,transparent)]',
        !flat && !good && 'bg-[color-mix(in_srgb,var(--viz-critical)_14%,transparent)]'
      )}
      style={flat ? undefined : { color: good ? 'var(--viz-good)' : 'var(--viz-critical)' }}
      title={`${sign}${percent}% vs ${periodLabel}`}
    >
      {flat ? '0%' : `${sign}${percent}%`}
    </span>
  )
}

// ── Empty / error states ──────────────────────────────────────────────────────

export function EmptyState({
  icon,
  message,
  action
}: {
  icon: React.ElementType
  message: string
  action?: React.ReactNode
}) {
  return <UIEmptyState compact icon={icon} title={message} action={action} className="flex-1" />
}

/** Shown in place of a card body when the dashboard payload failed to load. */
export function CardError({ onRetry }: { onRetry: () => void }) {
  return <ErrorState compact onRetry={onRetry} className="flex-1" />
}
