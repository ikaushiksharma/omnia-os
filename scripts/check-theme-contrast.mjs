#!/usr/bin/env node
/**
 * Validates every theme preset in packages/ui/src/styles/{globals,themes}.css.
 *
 * Two things are checked:
 *   1. Contrast - each preset's colour pairs against every surface text can
 *      land on: the solid card, the page background, and the composited
 *      ambient surface (frosted card over gradient). The worst case wins.
 *   2. Sync — the preview swatches in apps/web/lib/theme-presets.ts equal the
 *      CSS values they claim to preview.
 *
 * Run after touching any theme value:  bun run check:themes
 */

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const STYLES = join(root, 'packages/ui/src/styles')
const PRESETS = join(root, 'apps/web/lib/theme-presets.ts')

/* Solid card, page background, and a representative ambient composite
   (82% card over the gradient). */
const SURFACES = {
  light: ['#fdfdfd', '#f5f5f6', '#f2f2f5'],
  dark: ['#16171a', '#0e0f11', '#1c1f27']
}
/* Sidebar sits on the page background (solid) or a 50% frost (ambient). */
const SIDEBARS = { light: ['#f5f5f6', '#eef0f6'], dark: ['#0e0f11', '#121620'] }

/* label -> [minimum ratio, why] */
const RULES = {
  'button primary': [4.5, 'label on --primary'],
  'button secondary': [4.5, 'label on --secondary'],
  'accent text': [4.5, '--accent-foreground on the accent tint'],
  'primary as text': [4.5, '`text-primary` links and icons'],
  'secondary as mark': [3.0, 'non-text marks'],
  'sidebar text': [4.5, '--sidebar-foreground on --sidebar']
}

const hex = (h) => {
  let s = h.trim().replace('#', '')
  if (s.length === 3)
    s = s
      .split('')
      .map((c) => c + c)
      .join('')
  return [0, 2, 4].map((i) => Number.parseInt(s.slice(i, i + 2), 16)).concat(1)
}

const parse = (c) => {
  const s = c.trim()
  if (s.startsWith('#')) return hex(s)
  const m = s.match(/rgba?\(([^)]+)\)/)
  if (!m) throw new Error(`unparseable colour: ${c}`)
  const p = m[1].split(',').map((x) => Number.parseFloat(x.trim()))
  return [p[0], p[1], p[2], p[3] ?? 1]
}

/** composite a colour with alpha over an opaque background */
const over = (fg, bg) =>
  [0, 1, 2].map((i) => Math.round(fg[i] * fg[3] + bg[i] * (1 - fg[3]))).concat(1)

const luminance = (c) => {
  const f = (v) => {
    const x = v / 255
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2])
}

const ratio = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

/** naive but sufficient: these files are flat declaration blocks */
const blocks = (css) => {
  const out = {}
  for (const m of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim().split('\n').pop().trim()
    out[sel] = Object.fromEntries(
      [...m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()])
    )
  }
  return out
}

const themes = blocks(readFileSync(join(STYLES, 'themes.css'), 'utf8'))
const globals = blocks(readFileSync(join(STYLES, 'globals.css'), 'utf8'))
// liquid-glass has no block of its own — it *is* the :root/.dark base.
themes[':root[data-theme="liquid-glass"]'] = globals[':root']
themes['.dark[data-theme="liquid-glass"]'] = globals['.dark']

const failures = []
const checked = []

for (const [sel, v] of Object.entries(themes)) {
  if (!sel.includes('data-theme')) continue
  const mode = sel.startsWith('.dark') ? 'dark' : 'light'
  const id = sel.match(/"([^"]+)"/)[1]
  const base = mode === 'dark' ? globals['.dark'] : globals[':root']
  const get = (k) => v[k] ?? base[k]
  const surfaces = SURFACES[mode].map(hex)
  const sidebars = SIDEBARS[mode].map(hex)
  const worst = (fn, list) => Math.min(...list.map(fn))

  const primary = parse(get('--primary'))
  const secondary = parse(get('--secondary'))

  const results = {
    'button primary': ratio(parse(get('--primary-foreground')), primary),
    'button secondary': ratio(parse(get('--secondary-foreground')), secondary),
    'accent text': worst((s) => {
      const bg = over(parse(get('--accent')), s)
      return ratio(over(parse(get('--accent-foreground')), bg), bg)
    }, surfaces),
    'primary as text': worst((s) => ratio(primary, s), surfaces),
    'secondary as mark': worst((s) => ratio(secondary, s), surfaces),
    'sidebar text': worst((s) => ratio(parse(get('--sidebar-foreground')), s), sidebars)
  }

  for (const [label, value] of Object.entries(results)) {
    const [min, why] = RULES[label]
    checked.push(1)
    if (value < min) failures.push({ id, mode, label, value, min, why })
  }
}

/* ── preview swatches must match the CSS they preview ──────────────────── */
const ts = readFileSync(PRESETS, 'utf8')
const presetBody = ts.slice(ts.indexOf('export const themePresets'), ts.indexOf('const presetIds'))
const SWATCH_KEYS = [
  ['primary', '--primary'],
  ['secondary', '--secondary'],
  ['gradientFrom', '--gradient-from'],
  ['gradientVia', '--gradient-via'],
  ['gradientTo', '--gradient-to']
]

const drift = []
for (const m of presetBody.matchAll(
  /id: '([\w-]+)',[\s\S]*?light: \{([\s\S]*?)\},[\s\S]*?dark: \{([\s\S]*?)\}\s*\}/g
)) {
  const [, id, light, dark] = m
  for (const [mode, body] of [
    ['light', light],
    ['dark', dark]
  ]) {
    const sel = mode === 'dark' ? `.dark[data-theme="${id}"]` : `:root[data-theme="${id}"]`
    const css = themes[sel]
    if (!css) {
      drift.push({ id, mode, key: '(whole preset)', ts: 'declared', css: 'no CSS block' })
      continue
    }
    const want = Object.fromEntries(
      [...body.matchAll(/(\w+): '([^']+)'/g)].map((d) => [d[1], d[2]])
    )
    for (const [k, cssKey] of SWATCH_KEYS) {
      const a = want[k]?.toLowerCase()
      const b = css[cssKey]?.toLowerCase()
      if (a !== b) drift.push({ id, mode, key: k, ts: a, css: b })
    }
  }
}

for (const f of failures) {
  console.error(
    `FAIL  ${f.id.padEnd(16)} ${f.mode.padEnd(5)} ${f.label.padEnd(18)} ` +
      `${f.value.toFixed(2)} < ${f.min}   (${f.why})`
  )
}
for (const d of drift) {
  console.error(
    `DRIFT ${d.id.padEnd(16)} ${d.mode.padEnd(5)} ${d.key.padEnd(18)} ts=${d.ts} css=${d.css}`
  )
}

if (failures.length || drift.length) {
  console.error(`\n${failures.length} contrast failure(s), ${drift.length} swatch drift(s)`)
  process.exit(1)
}

const themeCount = Object.keys(themes).filter((s) => s.includes('data-theme')).length / 2
console.log(`${checked.length} contrast checks pass across ${themeCount} themes (light + dark)`)
console.log('preview swatches match the CSS')
