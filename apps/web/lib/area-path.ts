export type XY = readonly [x: number, y: number]

const at = (n: number) => n.toFixed(1)

/**
 * A smooth line through evenly spaced points that never overshoots them (monotone cubic,
 * Fritsch-Carlson), so a day at zero is drawn at zero.
 */
export function linePath(points: readonly XY[]): string {
  const [first] = points
  if (!first) return ''
  if (points.length === 1) return `M${at(first[0])} ${at(first[1])}h.01`

  const slope = (i: number) => {
    const a = points[i] as XY
    const b = points[i + 1] as XY
    return (b[1] - a[1]) / (b[0] - a[0])
  }
  const last = points.length - 1
  const tangent = (i: number) => {
    if (i === 0) return slope(0)
    if (i === last) return slope(last - 1)
    const before = slope(i - 1)
    const after = slope(i)
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after)
  }

  let path = `M${at(first[0])} ${at(first[1])}`
  for (let i = 0; i < last; i++) {
    const [x0, y0] = points[i] as XY
    const [x1, y1] = points[i + 1] as XY
    const third = (x1 - x0) / 3
    path += `C${at(x0 + third)} ${at(y0 + tangent(i) * third)} ${at(x1 - third)} ${at(
      y1 - tangent(i + 1) * third
    )} ${at(x1)} ${at(y1)}`
  }
  return path
}

/** Splits at gaps, so days without a value leave a hole instead of a made-up line. */
export function segments(points: readonly (XY | null)[]): XY[][] {
  const runs: XY[][] = [[]]
  for (const point of points) {
    if (point) runs.at(-1)?.push(point)
    else if (runs.at(-1)?.length) runs.push([])
  }
  return runs.filter((run) => run.length > 0)
}

/** Whole-number axis steps from zero that reach the highest value: 0, 5, 10, 15. */
export function axisTicks(max: number, count = 4): number[] {
  const rough = Math.max(1, max) / count
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = Math.max(1, ([1, 2, 5, 10].find((n) => n * power >= rough) as number) * power)
  const top = Math.ceil(Math.max(1, max) / step)
  return Array.from({ length: top + 1 }, (_, i) => i * step)
}
