'use client'

import { notesApi } from '@repo/api-client'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

interface NodePos {
  id: number
  label: string
  x: number
  y: number
  vx: number
  vy: number
}

const W = 800
const H = 500
const NODE_R = 20
const ITERATIONS = 200

function runForceLayout(
  nodes: { id: number; label: string }[],
  edges: { source: number; target: number }[]
): NodePos[] {
  const positions: NodePos[] = nodes.map((n, i) => ({
    id: n.id,
    label: n.label,
    x: W / 2 + Math.cos((2 * Math.PI * i) / nodes.length) * 150,
    y: H / 2 + Math.sin((2 * Math.PI * i) / nodes.length) * 150,
    vx: 0,
    vy: 0
  }))

  for (let iter = 0; iter < ITERATIONS; iter++) {
    // Repulsion
    for (let i = 0; i < positions.length; i++) {
      const a = positions[i]
      if (!a) continue
      for (let j = i + 1; j < positions.length; j++) {
        const b = positions[j]
        if (!b) continue
        const dx = b.x - a.x
        const dy = b.y - a.y
        const dist = Math.sqrt(dx * dx + dy * dy) || 1
        const force = 3000 / (dist * dist)
        a.vx -= (dx / dist) * force
        a.vy -= (dy / dist) * force
        b.vx += (dx / dist) * force
        b.vy += (dy / dist) * force
      }
    }
    // Attraction along edges
    for (const e of edges) {
      const a = positions.find((p) => p.id === e.source)
      const b = positions.find((p) => p.id === e.target)
      if (!a || !b) continue
      const dx = b.x - a.x
      const dy = b.y - a.y
      const dist = Math.sqrt(dx * dx + dy * dy) || 1
      const force = dist * 0.01
      a.vx += (dx / dist) * force
      a.vy += (dy / dist) * force
      b.vx -= (dx / dist) * force
      b.vy -= (dy / dist) * force
    }
    // Center gravity
    for (const p of positions) {
      p.vx += (W / 2 - p.x) * 0.002
      p.vy += (H / 2 - p.y) * 0.002
    }
    // Apply + dampen
    for (const p of positions) {
      p.x = Math.max(NODE_R, Math.min(W - NODE_R, p.x + p.vx))
      p.y = Math.max(NODE_R, Math.min(H - NODE_R, p.y + p.vy))
      p.vx *= 0.85
      p.vy *= 0.85
    }
  }

  return positions
}

export function NoteGraph() {
  const { data, isLoading } = useQuery({
    queryKey: ['notes-graph'],
    queryFn: notesApi.getGraph
  })

  const [positions, setPositions] = useState<NodePos[]>([])
  const [hovered, setHovered] = useState<number | null>(null)

  useEffect(() => {
    if (!data || data.nodes.length === 0) return
    const pos = runForceLayout(data.nodes, data.edges)
    setPositions(pos)
  }, [data])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
        Loading graph…
      </div>
    )
  }

  if (!data || data.nodes.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
        No linked notes yet. Use <code className="mx-1 bg-muted px-1 rounded">[[note-id]]</code> in
        notes to create links.
      </div>
    )
  }

  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto"
        style={{ maxHeight: H }}
        aria-label="Note knowledge graph"
      >
        {/* Edges */}
        {data.edges.map((e) => {
          const edgeKey = `${e.source}-${e.target}`
          const a = positions.find((p) => p.id === e.source)
          const b = positions.find((p) => p.id === e.target)
          if (!a || !b) return null
          return (
            <line
              key={edgeKey}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="hsl(var(--border))"
              strokeWidth={1.5}
            />
          )
        })}

        {/* Nodes */}
        {positions.map((p) => (
          <g key={p.id}>
            <a
              href={`/productivity/notes/${p.id}`}
              onMouseEnter={() => setHovered(p.id)}
              onMouseLeave={() => setHovered(null)}
            >
              <circle
                cx={p.x}
                cy={p.y}
                r={NODE_R}
                fill={hovered === p.id ? 'hsl(var(--primary))' : 'hsl(var(--primary)/0.2)'}
                stroke="hsl(var(--primary))"
                strokeWidth={1.5}
                className="transition-all cursor-pointer"
              >
                <title>{p.label}</title>
              </circle>
            </a>
            <text
              x={p.x}
              y={p.y + NODE_R + 12}
              textAnchor="middle"
              fontSize={10}
              fill="hsl(var(--muted-foreground))"
              className="select-none"
            >
              {p.label.length > 16 ? p.label.slice(0, 15) + '…' : p.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}
