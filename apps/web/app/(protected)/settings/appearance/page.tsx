'use client'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@repo/ui/components/alert-dialog'
import { Button } from '@repo/ui/components/button'
import { Label } from '@repo/ui/components/label'
import { Switch } from '@repo/ui/components/switch'
import { cn } from '@repo/ui/lib/utils'
import { Check, Monitor, Moon, RotateCcw, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useSyncExternalStore } from 'react'
import { toast } from 'sonner'
import { refractionLevels, themePresets, useThemeStore } from '@/lib/theme-store'
import { SettingsSection } from '../settings-section'

const colorModes = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor }
] as const

const noopSubscribe = () => () => {}

/** next-themes only knows the stored mode after mount; until then nothing is "selected". */
function useMounted() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  )
}

export default function AppearancePage() {
  const { config, setPreset, setAmbient, setReduceMotion, setRefractionIntensity, reset } =
    useThemeStore()
  const { theme, resolvedTheme, setTheme } = useTheme()
  const mounted = useMounted()

  // Preview the swatch that will actually be applied; light is the safe first paint.
  const previewMode = mounted && resolvedTheme === 'dark' ? 'dark' : 'light'

  const resetAll = () => {
    reset()
    setTheme('system')
    toast.success('Appearance reset to defaults')
  }

  return (
    <>
      <SettingsSection title="Color mode" description="Light, dark, or follow your system.">
        <fieldset className="inline-flex w-full max-w-sm rounded-lg border bg-surface-sunken p-0.5">
          <legend className="sr-only">Color mode</legend>
          {colorModes.map(({ value, label, icon: Icon }) => {
            const selected = mounted && theme === value
            return (
              <button
                key={value}
                type="button"
                aria-pressed={selected}
                onClick={() => setTheme(value)}
                className={cn(
                  'flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  selected
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </button>
            )
          })}
        </fieldset>
      </SettingsSection>

      <SettingsSection
        title="Accent"
        description={`The color used for buttons, links and focus. Previews show ${previewMode} mode.`}
      >
        <fieldset className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <legend className="sr-only">Accent color</legend>
          {themePresets.map((preset) => {
            const swatch = preset[previewMode]
            const selected = config.presetId === preset.id
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setPreset(preset.id)}
                aria-pressed={selected}
                className={cn(
                  'group flex flex-col gap-2.5 rounded-xl border bg-card p-2.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  selected ? 'border-primary ring-1 ring-primary' : 'hover:bg-muted/50'
                )}
              >
                {/* A tiny neutral card with the accent applied, so the choice reads as UI. */}
                <div
                  aria-hidden
                  className="relative flex flex-col gap-1.5 rounded-lg border bg-background p-2.5"
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: swatch.primary }}
                    />
                    <span className="h-1.5 w-12 rounded-full bg-muted-foreground/30" />
                  </div>
                  <span className="h-1.5 w-full rounded-full bg-muted" />
                  <span className="h-1.5 w-2/3 rounded-full bg-muted" />
                  <div className="mt-1 flex items-center gap-1.5">
                    <span
                      className="h-4 w-10 rounded"
                      style={{ backgroundColor: swatch.primary }}
                    />
                    <span
                      className="h-4 w-6 rounded border"
                      style={{ borderColor: swatch.secondary }}
                    />
                    <span
                      className="ml-auto size-2.5 rounded-full"
                      style={{ backgroundColor: swatch.secondary }}
                    />
                  </div>
                  {selected && (
                    <span className="absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check className="size-3" />
                    </span>
                  )}
                </div>
                <span className="px-0.5">
                  <span className="block text-sm font-medium">{preset.name}</span>
                  <span className="mt-0.5 block line-clamp-1 text-xs text-muted-foreground">
                    {preset.description}
                  </span>
                </span>
              </button>
            )
          })}
        </fieldset>
      </SettingsSection>

      <SettingsSection
        title="Ambient backdrop"
        description="A theme-colored veil behind translucent panels. Off keeps surfaces solid."
        action={
          <Switch
            id="ambient-backdrop"
            checked={config.ambient}
            onCheckedChange={setAmbient}
            aria-label="Ambient backdrop"
          />
        }
      >
        {config.ambient ? (
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">Blur intensity</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {refractionLevels.map((level) => {
                const selected = config.refractionIntensity === level.value
                return (
                  <button
                    key={level.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setRefractionIntensity(level.value)}
                    className={cn(
                      'flex flex-col items-start gap-0.5 rounded-lg border bg-card px-3 py-2.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      selected ? 'border-primary ring-1 ring-primary' : 'hover:bg-muted/50'
                    )}
                  >
                    <span className="text-sm font-medium">{level.label}</span>
                    <span className="text-xs text-muted-foreground">{level.hint}</span>
                  </button>
                )
              })}
            </div>
          </fieldset>
        ) : (
          <Label htmlFor="ambient-backdrop" className="font-normal text-muted-foreground">
            Turn it on to choose how much the panels blur what sits behind them.
          </Label>
        )}
      </SettingsSection>

      <SettingsSection title="Motion">
        <div className="flex items-center justify-between gap-4">
          <div className="grid gap-1">
            <Label htmlFor="reduce-motion">Reduce motion</Label>
            <p id="reduce-motion-description" className="text-sm text-muted-foreground">
              Keep the ambient backdrop still and reduce decorative movement. Your device’s motion
              preference also applies.
            </p>
          </div>
          <Switch
            id="reduce-motion"
            checked={config.reduceMotion}
            onCheckedChange={setReduceMotion}
            aria-describedby="reduce-motion-description"
          />
        </div>
      </SettingsSection>

      <div className="flex justify-end">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline">
              <RotateCcw aria-hidden />
              Reset to defaults
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Reset appearance?</AlertDialogTitle>
              <AlertDialogDescription>
                Color mode goes back to System and the accent to Cobalt. Ambient backdrop turns on
                and Reduce motion turns off.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={resetAll}>Reset</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </>
  )
}
