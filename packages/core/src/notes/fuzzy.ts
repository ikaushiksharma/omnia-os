/**
 * Subsequence match score for the `[[` link picker and the note switcher — `null` when `query`
 * is not a subsequence of `text`. Rewards prefix matches, word-start hits and contiguous runs,
 * and lightly prefers shorter titles, so "mtg" ranks "Meeting notes" above "Summit agenda".
 */
export function scoreMatch(query: string, text: string): number | null {
  const q = query.trim().toLowerCase()
  const t = text.toLowerCase()
  if (!q) return 0
  if (t === q) return 1000
  if (t.startsWith(q)) return 800 - t.length
  const idx = t.indexOf(q)
  if (idx !== -1) return 600 - idx * 2 - t.length

  let score = 0
  let ti = 0
  let run = 0
  for (const ch of q) {
    const found = t.indexOf(ch, ti)
    if (found === -1) return null
    const atWordStart = found === 0 || /[\s\-_/.]/.test(t[found - 1] ?? '')
    run = found === ti ? run + 1 : 0
    score += 10 + (atWordStart ? 15 : 0) + run * 5 - Math.min(found - ti, 10)
    ti = found + 1
  }
  return score - t.length * 0.1
}

/** Items ranked by `scoreMatch` over `getText`, dropping non-matches. */
export function fuzzyFilter<T>(
  items: readonly T[],
  query: string,
  getText: (item: T) => string,
  limit = 20
): T[] {
  if (!query.trim()) return items.slice(0, limit)
  const scored: { item: T; score: number }[] = []
  for (const item of items) {
    const score = scoreMatch(query, getText(item))
    if (score !== null) scored.push({ item, score })
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.item)
}
