/**
 * Theme preset data + the pre-paint bootstrap.
 *
 * Deliberately framework-free and NOT a client module: the root layout is a
 * Server Component and needs THEME_INIT_SCRIPT at render time, which it cannot
 * pull out of a 'use client' file. The React glue lives in theme-store.tsx.
 *
 * The colour values here are swatches for the settings preview only — the
 * values that actually style the app live in packages/ui/src/styles/themes.css
 * and must be kept in step with these.
 */

export interface ThemeSwatch {
  primary: string
  secondary: string
  gradientFrom: string
  gradientVia: string
  gradientTo: string
}

export interface ThemePreset {
  id: string
  name: string
  description: string
  /** Swatches per colour mode — the settings preview shows the one that will
      actually be applied, so a dark-mode user sees the dark gradient. */
  light: ThemeSwatch
  dark: ThemeSwatch
}

export const themePresets: ThemePreset[] = [
  {
    // id kept as 'liquid-glass' so stored preferences from before the
    // redesign still resolve to the default.
    id: 'liquid-glass',
    name: 'Cobalt',
    description: 'The default. Cobalt on graphite',
    light: {
      primary: '#2f54c7',
      secondary: '#0e7490',
      gradientFrom: '#dfe6fb',
      gradientVia: '#f1f3f9',
      gradientTo: '#d8f1f6'
    },
    dark: {
      primary: '#8aa8ff',
      secondary: '#4cd7f6',
      gradientFrom: '#0e0f11',
      gradientVia: '#172554',
      gradientTo: '#1e3a8a'
    }
  },
  {
    id: 'midnight-aurora',
    name: 'Midnight Aurora',
    description: 'Deep violet and cyan, aurora over snow',
    light: {
      primary: '#6d28d9',
      secondary: '#0e7490',
      gradientFrom: '#e0e7ff',
      gradientVia: '#ede9fe',
      gradientTo: '#cffafe'
    },
    dark: {
      primary: '#a78bfa',
      secondary: '#22d3ee',
      gradientFrom: '#020617',
      gradientVia: '#4c1d95',
      gradientTo: '#155e75'
    }
  },
  {
    id: 'sunset-glow',
    name: 'Sunset Glow',
    description: 'Burnt orange melting into magenta',
    light: {
      primary: '#c2410c',
      secondary: '#be185d',
      gradientFrom: '#fef3c7',
      gradientVia: '#fecdd3',
      gradientTo: '#fae8ff'
    },
    dark: {
      primary: '#fb923c',
      secondary: '#f472b6',
      gradientFrom: '#1c1917',
      gradientVia: '#831843',
      gradientTo: '#7c2d12'
    }
  },
  {
    id: 'ocean-depths',
    name: 'Ocean Depths',
    description: 'Sky blue and emerald, lagoon light',
    light: {
      primary: '#0369a1',
      secondary: '#047857',
      gradientFrom: '#ecfeff',
      gradientVia: '#cffafe',
      gradientTo: '#d1fae5'
    },
    dark: {
      primary: '#38bdf8',
      secondary: '#34d399',
      gradientFrom: '#042f2e',
      gradientVia: '#164e63',
      gradientTo: '#14532d'
    }
  },
  {
    id: 'rose-garden',
    name: 'Rose Garden',
    description: 'Rose and purple, soft bloom',
    light: {
      primary: '#be123c',
      secondary: '#7e22ce',
      gradientFrom: '#fff1f2',
      gradientVia: '#fce7f3',
      gradientTo: '#faf5ff'
    },
    dark: {
      primary: '#fb7185',
      secondary: '#c084fc',
      gradientFrom: '#1c1917',
      gradientVia: '#831843',
      gradientTo: '#581c87'
    }
  },
  {
    id: 'forest-mist',
    name: 'Forest Mist',
    description: 'Pine and lime, morning canopy',
    light: {
      primary: '#157236',
      secondary: '#4d7c0f',
      gradientFrom: '#f0fdf4',
      gradientVia: '#ecfccb',
      gradientTo: '#fef9c3'
    },
    dark: {
      primary: '#4ade80',
      secondary: '#a3e635',
      gradientFrom: '#052e16',
      gradientVia: '#365314',
      gradientTo: '#422006'
    }
  },
  {
    id: 'neon-nights',
    name: 'Neon Nights',
    description: 'Electric fuchsia and cyan',
    light: {
      primary: '#a21caf',
      secondary: '#0e7490',
      gradientFrom: '#fae8ff',
      gradientVia: '#fdf4ff',
      gradientTo: '#e0f2fe'
    },
    dark: {
      primary: '#f0abfc',
      secondary: '#67e8f9',
      gradientFrom: '#09090b',
      gradientVia: '#4a044e',
      gradientTo: '#083344'
    }
  },
  {
    id: 'golden-hour',
    name: 'Golden Hour',
    description: 'Amber and gold, the last light',
    light: {
      primary: '#8f5806',
      secondary: '#b45309',
      gradientFrom: '#fefce8',
      gradientVia: '#fef3c7',
      gradientTo: '#ffedd5'
    },
    dark: {
      primary: '#fde047',
      secondary: '#fbbf24',
      gradientFrom: '#1c1917',
      gradientVia: '#713f12',
      gradientTo: '#7c2d12'
    }
  },
  {
    id: 'nordic-frost',
    name: 'Nordic Frost',
    description: 'Indigo and steel, cold and calm',
    light: {
      primary: '#4f46e5',
      secondary: '#0e7490',
      gradientFrom: '#eef2ff',
      gradientVia: '#e0e7ff',
      gradientTo: '#ecfeff'
    },
    dark: {
      primary: '#818cf8',
      secondary: '#22d3ee',
      gradientFrom: '#0b1120',
      gradientVia: '#1e293b',
      gradientTo: '#164e63'
    }
  },
  {
    id: 'crimson-ember',
    name: 'Crimson Ember',
    description: 'Deep red banked with amber',
    light: {
      primary: '#b91c1c',
      secondary: '#b45309',
      gradientFrom: '#fff1f2',
      gradientVia: '#ffe4e6',
      gradientTo: '#fef3c7'
    },
    dark: {
      primary: '#f87171',
      secondary: '#fbbf24',
      gradientFrom: '#180a0a',
      gradientVia: '#7f1d1d',
      gradientTo: '#78350f'
    }
  },
  {
    id: 'graphite-mono',
    name: 'Graphite Mono',
    description: 'Neutral greys, zero hue — for focus',
    light: {
      primary: '#52525b',
      secondary: '#71717a',
      gradientFrom: '#fafafa',
      gradientVia: '#f4f4f5',
      gradientTo: '#e4e4e7'
    },
    dark: {
      primary: '#d4d4d8',
      secondary: '#a1a1aa',
      gradientFrom: '#09090b',
      gradientVia: '#18181b',
      gradientTo: '#27272a'
    }
  },
  {
    id: 'sandstone-dune',
    name: 'Sandstone Dune',
    description: 'Terracotta and olive, warm earth',
    light: {
      primary: '#9a3412',
      secondary: '#5f7136',
      gradientFrom: '#fdf6ec',
      gradientVia: '#f7e7d3',
      gradientTo: '#eae5d0'
    },
    dark: {
      primary: '#fdba74',
      secondary: '#c4d18a',
      gradientFrom: '#1c1917',
      gradientVia: '#44403c',
      gradientTo: '#3f4a2a'
    }
  }
]

const presetIds = new Set(themePresets.map((p) => p.id))

export interface ThemeConfig {
  presetId: string
  /** Animated backdrop with frosted surfaces. Off = solid surfaces. */
  ambient: boolean
  reduceMotion: boolean
  refractionIntensity: number
}

/** Multiplier on the ambient frost blur radius. Only used when ambient is on. */
export const refractionLevels = [
  { value: 0.5, label: 'Light frost', hint: 'Backdrop stays sharp' },
  { value: 1, label: 'Balanced', hint: 'The default amount of blur' },
  { value: 1.6, label: 'Heavy frost', hint: 'Backdrop melts into color' }
] as const

export const MIN_REFRACTION = 0
export const MAX_REFRACTION = 2

export const defaultConfig: ThemeConfig = {
  presetId: 'liquid-glass',
  ambient: false,
  reduceMotion: false,
  refractionIntensity: 1
}

export const STORAGE_KEY = 'omniaos-theme'

/** Reject a preset id that no longer exists (renamed/removed between deploys)
    rather than writing a dead data-theme that matches no CSS block. */
export function normalize(raw: unknown): ThemeConfig {
  const c = (raw ?? {}) as Partial<ThemeConfig>
  const intensity = Number(c.refractionIntensity)
  return {
    presetId:
      typeof c.presetId === 'string' && presetIds.has(c.presetId)
        ? c.presetId
        : defaultConfig.presetId,
    ambient: typeof c.ambient === 'boolean' ? c.ambient : defaultConfig.ambient,
    reduceMotion: c.reduceMotion === true,
    refractionIntensity: Number.isFinite(intensity)
      ? Math.min(MAX_REFRACTION, Math.max(MIN_REFRACTION, intensity))
      : defaultConfig.refractionIntensity
  }
}

/** Runs before first paint, inlined in <head>. Without it the page paints the
    default preset and then snaps to the stored one after hydration. Mirrors
    applyThemeToDOM() in theme-store.tsx — change both together. */
export const THEME_INIT_SCRIPT = `(function(){try{
var ids=${JSON.stringify(themePresets.map((p) => p.id))};
var c=JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)})||'{}');
var id=ids.indexOf(c.presetId)>-1?c.presetId:'${defaultConfig.presetId}';
var r=typeof c.refractionIntensity==='number'&&isFinite(c.refractionIntensity)?Math.min(${MAX_REFRACTION},Math.max(${MIN_REFRACTION},c.refractionIntensity)):1;
var e=document.documentElement;
e.setAttribute('data-theme',id);
if(typeof c.ambient==='boolean'?c.ambient:${defaultConfig.ambient})e.setAttribute('data-ambient','on');
if(c.reduceMotion===true)e.setAttribute('data-reduce-motion','');
e.style.setProperty('--refraction-intensity',String(r));
}catch(_){}})()`
