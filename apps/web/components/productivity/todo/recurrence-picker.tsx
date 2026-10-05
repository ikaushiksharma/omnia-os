'use client'

import type { RecurrenceRule } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import { Label } from '@repo/ui/components/label'
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/components/popover'
import { ToggleGroup, ToggleGroupItem } from '@repo/ui/components/toggle-group'
import { cn } from '@repo/ui/lib/utils'
import { RotateCcw, X } from 'lucide-react'
import { useId, useState } from 'react'

const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

interface RecurrencePickerProps {
  value: RecurrenceRule | null
  onChange: (rule: RecurrenceRule | null) => void
}

export function RecurrencePicker({ value, onChange }: RecurrencePickerProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<RecurrenceRule['type']>(value?.type ?? 'daily')
  const [interval, setInterval] = useState(value?.interval ?? 1)
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(value?.daysOfWeek ?? [])
  const [dayOfMonth, setDayOfMonth] = useState(value?.dayOfMonth ?? 1)

  function buildRule(): RecurrenceRule {
    return {
      type,
      interval,
      ...(type === 'weekly' && daysOfWeek.length > 0 && { daysOfWeek }),
      ...(type === 'monthly' && { dayOfMonth })
    }
  }

  function handleSave() {
    onChange(buildRule())
    setOpen(false)
  }

  function handleClear() {
    onChange(null)
    setOpen(false)
  }

  const rule = value ? describeRule(value) : 'Does not repeat'
  const label = rule.charAt(0).toUpperCase() + rule.slice(1)
  const unit = type === 'daily' ? 'day(s)' : type === 'weekly' ? 'week(s)' : 'month(s)'

  return (
    <div className="inline-flex items-center gap-1">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="xs"
            className={cn(value && 'border-primary/50 text-primary')}
          >
            <RotateCcw />
            {label}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-64 space-y-4">
          <div className="space-y-1.5">
            <p id={`${id}-type`} className="text-xs font-medium text-muted-foreground">
              Repeat
            </p>
            <ToggleGroup
              type="single"
              variant="outline"
              size="sm"
              value={type}
              onValueChange={(v) => {
                if (v) setType(v as RecurrenceRule['type'])
              }}
              aria-labelledby={`${id}-type`}
              className="grid w-full grid-cols-3"
            >
              {(['daily', 'weekly', 'monthly'] as const).map((t) => (
                <ToggleGroupItem key={t} value={t} className="text-xs capitalize">
                  {t}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <div className="flex items-center gap-2">
            <Label htmlFor={`${id}-interval`} className="shrink-0 text-xs text-muted-foreground">
              Every
            </Label>
            <Input
              id={`${id}-interval`}
              type="number"
              min={1}
              max={99}
              value={interval}
              onChange={(e) => setInterval(Math.max(1, parseInt(e.target.value, 10) || 1))}
              className="h-8 w-16 text-center tabular-nums"
            />
            <span className="text-xs text-muted-foreground">{unit}</span>
          </div>

          {type === 'weekly' && (
            <div className="space-y-1.5">
              <p id={`${id}-days`} className="text-xs font-medium text-muted-foreground">
                On days
              </p>
              <ToggleGroup
                type="multiple"
                value={daysOfWeek.map(String)}
                onValueChange={(v) => setDaysOfWeek(v.map(Number).sort((a, b) => a - b))}
                aria-labelledby={`${id}-days`}
                className="flex-nowrap gap-1"
              >
                {DAYS.map((d, i) => (
                  <ToggleGroupItem
                    key={d}
                    value={String(i)}
                    aria-label={DAY_NAMES[i]}
                    className="size-7 min-w-7 rounded-full p-0 text-xs data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                  >
                    {d}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
          )}

          {type === 'monthly' && (
            <div className="flex items-center gap-2">
              <Label htmlFor={`${id}-dom`} className="shrink-0 text-xs text-muted-foreground">
                On the
              </Label>
              <Input
                id={`${id}-dom`}
                type="number"
                min={1}
                max={31}
                value={dayOfMonth}
                onChange={(e) =>
                  setDayOfMonth(Math.max(1, Math.min(31, parseInt(e.target.value, 10) || 1)))
                }
                className="h-8 w-16 text-center tabular-nums"
              />
              <span className="text-xs text-muted-foreground">of each month</span>
            </div>
          )}

          <div className="flex gap-2 border-t pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClear}
              className="flex-1"
            >
              Remove
            </Button>
            <Button type="button" size="sm" onClick={handleSave} className="flex-1">
              Save
            </Button>
          </div>
        </PopoverContent>
      </Popover>
      {value && (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Stop repeating"
          onClick={handleClear}
          className="text-muted-foreground hover:text-destructive"
        >
          <X />
        </Button>
      )}
    </div>
  )
}

function describeRule(rule: RecurrenceRule): string {
  const { type, interval, daysOfWeek } = rule
  const every = interval === 1 ? '' : `every ${interval} `
  if (type === 'daily') return interval === 1 ? 'Daily' : `Every ${interval} days`
  if (type === 'weekly') {
    if (!daysOfWeek?.length) return interval === 1 ? 'Weekly' : `Every ${interval} weeks`
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    const days = daysOfWeek.map((d: number) => dayNames[d]).join(', ')
    return `${every}week on ${days}`
  }
  if (type === 'monthly') {
    const day = rule.dayOfMonth
    return `${every}month${day ? ` on the ${day}${ordinal(day)}` : 'ly'}`
  }
  return 'Recurring'
}

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'] as const
  const v = n % 100
  const byTens = s[(((v - 20) % 10) + 4) % 4]
  const byOnes = s[v]
  return byTens ?? byOnes ?? 'th'
}
