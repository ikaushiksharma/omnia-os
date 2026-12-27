'use client'

import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import { Label } from '@repo/ui/components/label'
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/components/popover'
import { Switch } from '@repo/ui/components/switch'
import { Settings2 } from 'lucide-react'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import { useFocus } from './focus-provider'
import type { FocusSettings } from './timer-state'

const LENGTHS = [
  { key: 'work', label: 'Focus', max: 180 },
  { key: 'short_break', label: 'Short break', max: 60 },
  { key: 'long_break', label: 'Long break', max: 90 },
  { key: 'dailyGoal', label: 'Daily goal', max: 960 }
] as const

/** Keeps what is being typed, and saves it only when it is a usable number of minutes. */
function MinutesField({
  label,
  value,
  max,
  onSave
}: {
  label: string
  value: number
  max: number
  onSave: (minutes: number) => void
}) {
  const id = useId()
  const [text, setText] = useState(String(value))
  return (
    <div className="flex items-center justify-between gap-3">
      <Label htmlFor={id} className="text-sm font-normal">
        {label}
      </Label>
      <div className="flex items-center gap-2">
        <Input
          id={id}
          type="number"
          inputMode="numeric"
          min={1}
          max={max}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            const minutes = Number(e.target.value)
            if (Number.isInteger(minutes) && minutes >= 1 && minutes <= max) onSave(minutes)
          }}
          onBlur={() => setText(String(value))}
          className="h-8 w-18 text-right tabular-nums"
        />
        <span className="w-7 text-xs text-muted-foreground">min</span>
      </div>
    </div>
  )
}

export function FocusSettingsButton() {
  const id = useId()
  const { settings, updateSettings } = useFocus()

  async function setNotify(on: boolean) {
    if (on && (await Notification.requestPermission()) !== 'granted') {
      toast.error('Notifications are blocked. Allow them in your browser settings.')
      return
    }
    updateSettings({ notify: on })
  }

  const switches: { key: keyof FocusSettings; label: string; set: (on: boolean) => void }[] = [
    {
      key: 'autoBreak',
      label: 'Start breaks by themselves',
      set: (autoBreak) => updateSettings({ autoBreak })
    },
    { key: 'sound', label: 'Play a sound at the end', set: (sound) => updateSettings({ sound }) },
    { key: 'notify', label: 'Notify me when I’m in another tab', set: setNotify }
  ]

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Timer settings" title="Timer settings">
          <Settings2 />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 space-y-4">
        <div className="space-y-2">
          {LENGTHS.map(({ key, label, max }) => (
            <MinutesField
              key={key}
              label={label}
              value={settings[key]}
              max={max}
              onSave={(minutes) => updateSettings({ [key]: minutes })}
            />
          ))}
        </div>
        <div className="space-y-3 border-t pt-4">
          {switches.map(({ key, label, set }) => (
            <div key={key} className="flex items-center justify-between gap-3">
              <Label htmlFor={`${id}-${key}`} className="text-sm font-normal">
                {label}
              </Label>
              <Switch id={`${id}-${key}`} checked={Boolean(settings[key])} onCheckedChange={set} />
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">New lengths apply from the next session.</p>
      </PopoverContent>
    </Popover>
  )
}
