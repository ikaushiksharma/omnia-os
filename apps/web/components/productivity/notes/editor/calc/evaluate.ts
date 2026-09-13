/**
 * Evaluates calc-block lines with a sandboxed mathjs instance.
 *
 * mathjs is loaded on first use (it's large). Following mathjs' own security guidance, the
 * functions that can define code, import, or allocate unbounded memory are disabled; inputs are
 * length-capped. Each block has its own scope, so `rate = 0.2` on one line can be used below.
 */

type MathJs = typeof import('mathjs')
type Instance = ReturnType<MathJs['create']>

export interface CalcLineResult {
  text: string
  error?: boolean
}

export const MAX_LINE_LENGTH = 200
export const MAX_LINES = 200

let instance: Instance | null = null
let loading: Promise<Instance> | null = null

const BLOCKED = [
  'import',
  'createUnit',
  'evaluate',
  'parse',
  'compile',
  'simplify',
  'derivative',
  'resolve',
  'reviver',
  // Allocation: a single short line could otherwise ask for a 10k×10k matrix.
  'zeros',
  'ones',
  'identity',
  'range',
  'matrix',
  'sparse',
  'resize',
  'concat',
  'kron',
  'random',
  'randomInt',
  'pickRandom'
] as const

export function loadMath(): Promise<Instance> {
  if (instance) return Promise.resolve(instance)
  loading ??= import('mathjs').then(({ create, all }) => {
    // `all` is typed as optional by mathjs even though it is always exported.
    const math = create(all!)
    const evaluate = math.evaluate
    const blocked = () => {
      throw new Error('Not available in calc blocks')
    }
    math.import(Object.fromEntries(BLOCKED.map((name) => [name, blocked])), { override: true })
    instance = Object.assign(math, { safeEvaluate: evaluate }) as Instance
    return instance
  })
  return loading
}

export function isMathLoaded(): boolean {
  return instance !== null
}

function format(math: Instance, value: unknown): string | null {
  if (value === undefined || value === null) return null
  if (typeof value === 'function') return null
  if (typeof value === 'number' && !Number.isFinite(value)) return Number.isNaN(value) ? null : '∞'
  return math.format(value as never, { precision: 10, lowerExp: -9, upperExp: 15 })
}

const cache = new Map<string, (CalcLineResult | null)[]>()

/** One result (or null for blank/comment lines) per line. Memoised by the block's text. */
export function evaluateBlock(text: string): (CalcLineResult | null)[] | null {
  const math = instance
  if (!math) return null
  const hit = cache.get(text)
  if (hit) return hit
  const evaluate = (math as Instance & { safeEvaluate: Instance['evaluate'] }).safeEvaluate
  const scope = new Map<string, unknown>()
  const lines = text.split('\n')
  const results = lines.map((raw, i): CalcLineResult | null => {
    const line = raw.trim()
    if (!line || line.startsWith('#') || line.startsWith('//')) return null
    if (i >= MAX_LINES || line.length > MAX_LINE_LENGTH) return { text: 'too long', error: true }
    try {
      const out = format(math, evaluate(line, scope))
      return out === null ? null : { text: out }
    } catch {
      return { text: '?', error: true }
    }
  })
  if (cache.size > 100) cache.delete(cache.keys().next().value as string)
  cache.set(text, results)
  return results
}
