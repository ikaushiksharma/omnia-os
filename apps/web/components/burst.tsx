import type { CSSProperties } from 'react'

const DOTS = 12

/** A ring of dots flying out of its positioned parent. Mount it once, when something is finished. */
export function Burst({ color, reach = 34 }: { color?: string; reach?: number }) {
  return (
    <span
      aria-hidden
      className="ui-burst"
      style={{ '--burst-color': color, '--burst-reach': `${-reach}px` } as CSSProperties}
    >
      {Array.from({ length: DOTS }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: identical dots in a fixed ring
        <i key={i} style={{ '--angle': `${(360 / DOTS) * i}deg` } as CSSProperties} />
      ))}
    </span>
  )
}
