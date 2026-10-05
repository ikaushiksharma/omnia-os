'use client'

import { type NoteGraph as GraphData, notesApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import { Skeleton } from '@repo/ui/components/skeleton'
import { EmptyState, ErrorState } from '@repo/ui/components/state'
import { Switch } from '@repo/ui/components/switch'
import { useQuery } from '@tanstack/react-query'
import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationLinkDatum,
  type SimulationNodeDatum
} from 'd3-force'
import { ArrowLeft, Minus, Network, Plus, RotateCcw } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { noteKeys } from './notes-keys'

interface GNode extends SimulationNodeDatum {
  id: number
  label: string
  degree: number
}
type GLink = SimulationLinkDatum<GNode>

const MAX_NODES = 600

function useSimulation(data: GraphData | undefined, showOrphans: boolean) {
  const [tick, setTick] = useState(0)
  const graph = useMemo(() => {
    if (!data) return null
    const degree = new Map<number, number>()
    for (const e of data.edges) {
      degree.set(e.source, (degree.get(e.source) ?? 0) + 1)
      degree.set(e.target, (degree.get(e.target) ?? 0) + 1)
    }
    const nodes: GNode[] = data.nodes
      .filter((n) => showOrphans || degree.has(n.id))
      .slice(0, MAX_NODES)
      .map((n) => ({ id: n.id, label: n.label, degree: degree.get(n.id) ?? 0 }))
    const ids = new Set(nodes.map((n) => n.id))
    const links: GLink[] = data.edges
      .filter((e) => ids.has(e.source) && ids.has(e.target))
      .map((e) => ({ source: e.source, target: e.target }))
    return { nodes, links }
  }, [data, showOrphans])

  useEffect(() => {
    if (!graph) return
    const sim = forceSimulation(graph.nodes)
      .force(
        'link',
        forceLink<GNode, GLink>(graph.links)
          .id((d) => d.id)
          .distance(70)
          .strength(0.6)
      )
      .force('charge', forceManyBody().strength(-160))
      .force('center', forceCenter(0, 0))
      // A gentle pull keeps unlinked notes on screen instead of drifting to the edges.
      .force('x', forceX(0).strength(0.06))
      .force('y', forceY(0).strength(0.06))
      .force(
        'collide',
        forceCollide<GNode>().radius((d) => 10 + Math.min(d.degree, 8) * 1.5)
      )
      .stop()
    // Tick in animation frames so a large graph never blocks input (the old layout ran
    // 200 all-pairs iterations synchronously).
    let frame = 0
    const step = () => {
      for (let i = 0; i < 3; i++) sim.tick()
      setTick((t) => t + 1)
      if (sim.alpha() > sim.alphaMin()) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [graph])

  return { graph, tick }
}

export function NoteGraph() {
  const router = useRouter()
  const data = useQuery({ queryKey: noteKeys.graph, queryFn: notesApi.graph })
  const [showOrphans, setShowOrphans] = useState(true)
  const [filter, setFilter] = useState('')
  const [hover, setHover] = useState<number | null>(null)
  const [view, setView] = useState({ x: 0, y: 0, k: 1 })
  const drag = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 800, h: 600 })
  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setSize({ w: entry.contentRect.width, h: entry.contentRect.height })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const { graph } = useSimulation(data.data, showOrphans)

  const neighbours = useMemo(() => {
    const map = new Map<number, Set<number>>()
    for (const l of graph?.links ?? []) {
      const s = (l.source as GNode).id ?? (l.source as number)
      const t = (l.target as GNode).id ?? (l.target as number)
      if (!map.has(s)) map.set(s, new Set())
      if (!map.has(t)) map.set(t, new Set())
      map.get(s)!.add(t)
      map.get(t)!.add(s)
    }
    return map
  }, [graph])

  const q = filter.trim().toLowerCase()
  const isMatch = (n: GNode) => !q || n.label.toLowerCase().includes(q)
  const focus = hover
  const lit = (id: number) => focus === null || id === focus || neighbours.get(focus)?.has(id)

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-3 sm:px-6">
        <Button asChild variant="ghost" size="icon-sm">
          <Link href="/productivity/notes" aria-label="Back to notes">
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="font-semibold text-lg tracking-tight sm:text-xl">Note graph</h1>
        <span className="text-xs text-muted-foreground tabular-nums">
          {data.data ? `${data.data.nodes.length} notes · ${data.data.edges.length} links` : ''}
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-3">
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Highlight notes"
            aria-label="Highlight notes by title"
            className="h-8 w-44"
          />
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Switch id="graph-orphans" checked={showOrphans} onCheckedChange={setShowOrphans} />
            <label htmlFor="graph-orphans">Unlinked notes</label>
          </div>
          <div className="flex">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Zoom out"
              onClick={() => setView((v) => ({ ...v, k: Math.max(0.2, v.k / 1.25) }))}
            >
              <Minus />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Zoom in"
              onClick={() => setView((v) => ({ ...v, k: Math.min(4, v.k * 1.25) }))}
            >
              <Plus />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Reset view"
              onClick={() => setView({ x: 0, y: 0, k: 1 })}
            >
              <RotateCcw />
            </Button>
          </div>
        </div>
      </header>
      <div ref={boxRef} className="relative min-h-0 flex-1">
        {data.isPending ? (
          <Skeleton className="m-4 h-[calc(100%-2rem)] rounded-xl" />
        ) : data.isError ? (
          <div className="grid h-full place-items-center p-8">
            <ErrorState title="Couldn't load the graph" onRetry={() => data.refetch()} />
          </div>
        ) : !graph || graph.nodes.length === 0 ? (
          <div className="grid h-full place-items-center p-8">
            {data.data?.nodes.length ? (
              <EmptyState
                icon={Network}
                title="No links yet"
                description="None of your notes link to each other yet. Type [[ in a note to link one."
              />
            ) : (
              <EmptyState
                icon={Network}
                title="No notes yet"
                description="Notes you write and link together show up here."
                action={
                  <Button asChild size="sm">
                    <Link href="/productivity/notes">Go to notes</Link>
                  </Button>
                }
              />
            )}
          </div>
        ) : (
          <svg
            role="img"
            aria-label={`Graph of ${graph.nodes.length} notes and ${graph.links.length} links. Use the notes list for keyboard navigation.`}
            className="size-full cursor-grab touch-none select-none active:cursor-grabbing"
            onPointerDown={(e) => {
              ;(e.target as Element).setPointerCapture?.(e.pointerId)
              drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }
            }}
            onPointerMove={(e) => {
              const d = drag.current
              if (d)
                setView((v) => ({ ...v, x: d.vx + e.clientX - d.x, y: d.vy + e.clientY - d.y }))
            }}
            onPointerUp={() => {
              drag.current = null
            }}
            onWheel={(e) =>
              setView((v) => ({
                ...v,
                k: Math.min(4, Math.max(0.2, v.k * (e.deltaY < 0 ? 1.1 : 0.9)))
              }))
            }
          >
            <g
              transform={`translate(${size.w / 2 + view.x} ${size.h / 2 + view.y}) scale(${view.k})`}
            >
              {graph.links.map((l, i) => {
                const s = l.source as GNode
                const t = l.target as GNode
                const on = focus !== null && (s.id === focus || t.id === focus)
                return (
                  <line
                    // biome-ignore lint/suspicious/noArrayIndexKey: links have no id
                    key={i}
                    x1={s.x}
                    y1={s.y}
                    x2={t.x}
                    y2={t.y}
                    stroke={on ? 'var(--primary)' : 'var(--muted-foreground)'}
                    strokeOpacity={focus === null ? 0.35 : on ? 0.9 : 0.08}
                    strokeWidth={on ? 1.6 : 1}
                  />
                )
              })}
              {graph.nodes.map((n) => {
                const r = 5 + Math.min(n.degree, 8) * 1.2
                const dim = !lit(n.id) || (q && !isMatch(n))
                return (
                  // biome-ignore lint/a11y/noStaticElementInteractions: pointer affordance; the list is the keyboard path
                  <g
                    key={n.id}
                    transform={`translate(${n.x ?? 0} ${n.y ?? 0})`}
                    className="cursor-pointer"
                    opacity={dim ? 0.18 : 1}
                    onPointerEnter={() => setHover(n.id)}
                    onPointerLeave={() => setHover(null)}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => router.push(`/productivity/notes/${n.id}`)}
                  >
                    <circle
                      r={r}
                      fill={q && isMatch(n) ? 'var(--viz-warning)' : 'var(--primary)'}
                      fillOpacity={n.degree ? 0.9 : 0.45}
                      stroke="var(--background)"
                      strokeWidth={1.5}
                    />
                    {(n.degree >= 3 || hover === n.id || (q && isMatch(n)) || view.k > 1.6) && (
                      <text
                        y={r + 11}
                        textAnchor="middle"
                        fontSize={12}
                        fill="var(--foreground)"
                        paintOrder="stroke"
                        stroke="var(--background)"
                        strokeWidth={3}
                      >
                        {n.label.length > 28 ? `${n.label.slice(0, 27)}…` : n.label}
                      </text>
                    )}
                  </g>
                )
              })}
            </g>
          </svg>
        )}
      </div>
    </div>
  )
}
