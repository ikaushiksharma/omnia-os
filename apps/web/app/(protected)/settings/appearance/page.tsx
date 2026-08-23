'use client'

import { Button } from '@repo/ui/components/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/components/card'
import { cn } from '@repo/ui/lib/utils'
import { Check, Droplets, Monitor, Moon, Palette, RotateCcw, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { refractionLevels, themePresets, useThemeStore } from '@/lib/theme-store'

const colorModes = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor }
] as const

export default function AppearancePage() {
  const { config, setPreset, setRefractionIntensity, reset } = useThemeStore()
  const { theme, resolvedTheme, setTheme } = useTheme()

  // Preview the swatch that will actually be applied. resolvedTheme is
  // undefined until next-themes mounts; light is the safe first paint.
  const previewMode = resolvedTheme === 'dark' ? 'dark' : 'light'

  return (
    <div className="mx-auto max-w-7xl px-2 py-6 space-y-4 sm:px-4 md:px-8">
      <div>
        <h3 className="text-lg font-medium">Appearance</h3>
        <p className="text-sm text-muted-foreground">
          Customize the look and feel of your workspace with the predefined themes.
        </p>
      </div>

      {/* Color Mode Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sun className="size-4" />
            Color Mode
          </CardTitle>
          <CardDescription>Choose between light, dark, or system preference</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-2">
          {colorModes.map(({ value, label, icon: Icon }) => (
            <Button
              key={value}
              variant={theme === value ? 'default' : 'outline'}
              onClick={() => setTheme(value)}
              className="flex-1"
            >
              <Icon className="size-4 mr-1" />
              {label}
            </Button>
          ))}
        </CardContent>
      </Card>

      {/* Theme Presets Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Palette className="size-4" />
            Theme Presets
          </CardTitle>
          <CardDescription>
            Select a predefined color theme — previews show how each one looks in {previewMode} mode
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {themePresets.map((preset) => {
            const swatch = preset[previewMode]
            const selected = config.presetId === preset.id
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setPreset(preset.id)}
                aria-pressed={selected}
                title={preset.description}
                className={cn(
                  'relative group rounded-xl p-3 text-left transition-all duration-200',
                  'border hover:scale-[1.02] active:scale-[0.98]',
                  selected
                    ? 'border-primary ring-2 ring-primary/20'
                    : 'border-glass-border hover:border-primary/50'
                )}
              >
                {/* Preview gradient */}
                <div
                  className="h-16 rounded-lg mb-2 relative overflow-hidden"
                  style={{
                    background: `linear-gradient(135deg, ${swatch.gradientFrom}, ${swatch.gradientVia}, ${swatch.gradientTo})`
                  }}
                >
                  {/* Preview color dots */}
                  <div className="absolute bottom-2 left-2 flex gap-1">
                    <div
                      className="size-4 rounded-full border border-white/30"
                      style={{ backgroundColor: swatch.primary }}
                    />
                    <div
                      className="size-4 rounded-full border border-white/30"
                      style={{ backgroundColor: swatch.secondary }}
                    />
                  </div>
                  {/* Selected indicator */}
                  {selected && (
                    <div className="absolute top-2 right-2 size-5 rounded-full bg-primary flex items-center justify-center">
                      <Check className="size-3 text-primary-foreground" />
                    </div>
                  )}
                </div>
                <span className="text-sm font-medium">{preset.name}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground line-clamp-2">
                  {preset.description}
                </span>
              </button>
            )
          })}
        </CardContent>
      </Card>

      {/* Glass Intensity Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Droplets className="size-4" />
            Glass Intensity
          </CardTitle>
          <CardDescription>How much the frosted panels blur what sits behind them</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 sm:flex-row">
          {refractionLevels.map((level) => (
            <Button
              key={level.value}
              variant={config.refractionIntensity === level.value ? 'default' : 'outline'}
              onClick={() => setRefractionIntensity(level.value)}
              className="flex-1 flex-col items-start h-auto py-2"
            >
              <span className="text-sm font-medium">{level.label}</span>
              <span className="text-xs opacity-70 font-normal">{level.hint}</span>
            </Button>
          ))}
        </CardContent>
      </Card>

      {/* Reset Section */}
      <div className="flex justify-end">
        <Button variant="outline" onClick={reset}>
          <RotateCcw className="size-4 mr-2" />
          Reset to Default
        </Button>
      </div>
    </div>
  )
}
