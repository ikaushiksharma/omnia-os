/** Read a whole number from a query string, falling back when it is missing or not a number. */
export function clampInt(value: string | undefined, min: number, max: number, fallback: number) {
  const parsed = Number.parseInt(value ?? '', 10)
  return Number.isNaN(parsed) ? fallback : Math.min(max, Math.max(min, parsed))
}
