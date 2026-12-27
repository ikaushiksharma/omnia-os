'use client'

import type { CreateHabitInput, Habit } from '@repo/api-client'
import {
  type DayKey,
  HABIT_CATEGORY_MAX,
  HABIT_COLORS,
  HABIT_DESCRIPTION_MAX,
  HABIT_NAME_MAX,
  HABIT_PRESETS,
  HABIT_TIME_OF_DAY_LABELS,
  HABIT_TIMES_OF_DAY,
  HABIT_UNIT_MAX,
  type HabitColor,
  type HabitFrequency,
  type HabitPreset,
  type HabitTimeOfDay,
  type HabitType,
  scheduledWeekdays,
  timesPerWeek,
  WEEKDAY_SHORT
} from '@repo/core'
import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import { Label } from '@repo/ui/components/label'
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/components/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@repo/ui/components/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@repo/ui/components/sheet'
import { Switch } from '@repo/ui/components/switch'
import { Textarea } from '@repo/ui/components/textarea'
import { ToggleGroup, ToggleGroupItem } from '@repo/ui/components/toggle-group'
import { cn } from '@repo/ui/lib/utils'
import { Loader2 } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { formatReminder, HABIT_COLOR_CLASSES } from './habit-display'
import { useCreateHabit, useUpdateHabit } from './use-habit-actions'
import { useHabitList } from './use-habit-queries'

const EMOJI = [
  '💧',
  '🏃',
  '🚶',
  '🏋️',
  '🧘',
  '🪷',
  '😴',
  '💊',
  '🥗',
  '🍎',
  '📚',
  '📓',
  '✍️',
  '🧠',
  '🎯',
  '💻',
  '🎸',
  '🎨',
  '🗒️',
  '📥',
  '🧹',
  '🍳',
  '📞',
  '🙏',
  '🌱',
  '☀️',
  '🌙',
  '🚭',
  '📵',
  '💰',
  '🦷',
  '🐶'
]
/** Monday-first, the order people think in. */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]
const HOURS = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`)

interface FormState {
  name: string
  description: string
  icon: string
  color: HabitColor
  type: HabitType
  targetValue: string
  unit: string
  stepValue: string
  frequencyType: HabitFrequency
  weekdays: number[]
  timesPerWeek: number
  timeOfDay: HabitTimeOfDay
  startDate: DayKey
  reminderOn: boolean
  reminderTime: string
  presetKey: string | null
  category: string
}

function blank(today: DayKey): FormState {
  return {
    name: '',
    description: '',
    icon: '',
    color: 'violet',
    type: 'boolean',
    targetValue: '',
    unit: '',
    stepValue: '1',
    frequencyType: 'daily',
    weekdays: [1, 2, 3, 4, 5],
    timesPerWeek: 3,
    timeOfDay: 'anytime',
    startDate: today,
    reminderOn: false,
    reminderTime: '20:00',
    presetKey: null,
    category: ''
  }
}

function fromSchedule(h: Pick<Habit, 'frequencyType' | 'frequencyValues'>) {
  const schedule = { ...h, type: 'boolean' as const, targetValue: null, startDate: '2000-01-01' }
  return {
    weekdays: h.frequencyType === 'specific_days' ? scheduledWeekdays(schedule) : [1, 2, 3, 4, 5],
    timesPerWeek: h.frequencyType === 'times_per_week' ? timesPerWeek(schedule) : 3
  }
}

function fromHabit(h: Habit): FormState {
  return {
    name: h.name,
    description: h.description ?? '',
    icon: h.icon ?? '',
    color: h.color ?? 'violet',
    type: h.type,
    targetValue: h.targetValue != null ? String(h.targetValue) : '',
    unit: h.unit ?? '',
    stepValue: h.stepValue != null ? String(h.stepValue) : '1',
    frequencyType: h.frequencyType,
    ...fromSchedule(h),
    timeOfDay: h.timeOfDay,
    startDate: h.startDate,
    reminderOn: Boolean(h.reminder?.isEnabled),
    reminderTime: h.reminder?.reminderTime ?? '20:00',
    presetKey: h.presetKey,
    category: h.category ?? ''
  }
}

function fromPreset(p: HabitPreset, today: DayKey, prev: FormState): FormState {
  return {
    ...prev,
    name: p.name,
    description: p.description,
    icon: p.icon,
    color: p.color,
    type: p.type,
    targetValue: p.targetValue != null ? String(p.targetValue) : '',
    unit: p.unit ?? '',
    stepValue: p.stepValue != null ? String(p.stepValue) : '1',
    frequencyType: p.frequencyType,
    ...fromSchedule(p),
    timeOfDay: p.timeOfDay,
    startDate: today,
    presetKey: p.key
  }
}

type FieldKey = 'name' | 'target' | 'step' | 'weekdays'
type FormErrors = Partial<Record<FieldKey, string>>
/** Form order, so focus lands on the first problem a reader would hit. */
const FIELD_ORDER: FieldKey[] = ['name', 'target', 'step', 'weekdays']

function validate(f: FormState): FormErrors {
  const errors: FormErrors = {}
  if (!f.name.trim()) errors.name = 'Give the habit a name.'
  if (f.type === 'numeric' && !(Number(f.targetValue) > 0))
    errors.target = 'Set a daily goal above zero.'
  if (f.type === 'numeric' && !(Number(f.stepValue) > 0)) errors.step = 'Must be above zero.'
  if (f.frequencyType === 'specific_days' && f.weekdays.length === 0)
    errors.weekdays = 'Pick at least one day.'
  return errors
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} className="text-xs text-destructive">
      {message}
    </p>
  )
}

function toInput(f: FormState): CreateHabitInput {
  const numeric = f.type === 'numeric'
  return {
    name: f.name.trim(),
    description: f.description.trim() || null,
    icon: f.icon || null,
    color: f.color,
    type: f.type,
    targetValue: numeric ? Number(f.targetValue) : null,
    unit: numeric ? f.unit.trim() || null : null,
    stepValue: numeric ? Number(f.stepValue) : null,
    frequencyType: f.frequencyType,
    frequencyValues:
      f.frequencyType === 'specific_days'
        ? f.weekdays
        : f.frequencyType === 'times_per_week'
          ? f.timesPerWeek
          : null,
    timeOfDay: f.timeOfDay,
    startDate: f.startDate,
    presetKey: f.presetKey,
    category: f.category.trim() || null,
    reminder: f.reminderOn ? { reminderTime: f.reminderTime, isEnabled: true } : null
  }
}

function Field({
  label,
  htmlFor,
  hint,
  error,
  children
}: {
  label: string
  htmlFor?: string
  hint?: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="grid content-start gap-2">
      <Label htmlFor={htmlFor} className="text-sm">
        {label}
      </Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      {htmlFor && <FieldError id={`${htmlFor}-error`} message={error} />}
    </div>
  )
}

export function HabitSheet({
  open,
  onOpenChange,
  habit,
  today
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Edit this habit; omit to create. */
  habit?: Habit | null
  today: DayKey
}) {
  const id = useId()
  const [form, setForm] = useState<FormState>(() => (habit ? fromHabit(habit) : blank(today)))
  const [errors, setErrors] = useState<FormErrors>({})
  const create = useCreateHabit()
  const update = useUpdateHabit()
  const { data: habits = [] } = useHabitList()
  const categories = [...new Set(habits.flatMap((h) => h.category ?? []))]
  const pending = create.isPending || update.isPending

  useEffect(() => {
    if (open) {
      setForm(habit ? fromHabit(habit) : blank(today))
      setErrors({})
    }
  }, [open, habit, today])

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }))
  // Re-check live once a field has been flagged, so errors clear as they're fixed.
  useEffect(() => {
    setErrors((prev) => {
      if (Object.keys(prev).length === 0) return prev
      const next = validate(form)
      const kept: FormErrors = {}
      for (const k of FIELD_ORDER) if (prev[k] && next[k]) kept[k] = next[k]
      return kept
    })
  }, [form])

  const fieldId = (k: FieldKey) => `${id}-${k}`
  const invalidProps = (k: FieldKey) =>
    errors[k] ? { 'aria-invalid': true as const, 'aria-describedby': `${fieldId(k)}-error` } : {}

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const problems = validate(form)
    setErrors(problems)
    const first = FIELD_ORDER.find((k) => problems[k])
    if (first) {
      const el = document.getElementById(fieldId(first))
      const target = first === 'weekdays' ? el?.querySelector<HTMLElement>('button') : el
      target?.focus()
      return
    }
    const input = toInput(form)
    const done = { onSuccess: () => onOpenChange(false) }
    if (habit) update.mutate({ id: habit.id, input }, done)
    else create.mutate(input, done)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-md">
        <SheetHeader className="border-b border-border">
          <SheetTitle>{habit ? 'Edit habit' : 'New habit'}</SheetTitle>
          <SheetDescription>
            {habit
              ? 'Changes apply to history too. Streaks are recalculated.'
              : 'Pick a starter or make your own.'}
          </SheetDescription>
        </SheetHeader>

        <form id={`${id}-form`} onSubmit={submit} className="grid gap-6 p-4" noValidate>
          {!habit && (
            <div className="grid gap-2">
              <p className="font-medium text-sm">Starters</p>
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
                {HABIT_PRESETS.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setForm((f) => fromPreset(p, today, f))}
                    aria-pressed={form.presetKey === p.key}
                    className={cn(
                      'flex shrink-0 items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm transition-colors hover:bg-muted',
                      form.presetKey === p.key && 'border-primary bg-primary/10 text-foreground'
                    )}
                  >
                    <span aria-hidden>{p.icon}</span>
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-start gap-3">
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label={form.icon ? `Icon ${form.icon}. Change` : 'Choose an icon'}
                  className={cn(
                    'mt-7 flex size-12 shrink-0 items-center justify-center rounded-xl border border-border text-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    HABIT_COLOR_CLASSES[form.color].soft
                  )}
                >
                  {form.icon || '＋'}
                </button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-72">
                <div className="grid grid-cols-8 gap-1">
                  {EMOJI.map((e) => (
                    <button
                      key={e}
                      type="button"
                      onClick={() => set('icon', e)}
                      className={cn(
                        'flex size-8 items-center justify-center rounded-md text-lg hover:bg-muted',
                        form.icon === e && 'bg-primary/20'
                      )}
                      aria-label={`Use ${e}`}
                    >
                      {e}
                    </button>
                  ))}
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <Input
                    value={form.icon}
                    onChange={(e) => set('icon', [...e.target.value].slice(-2).join(''))}
                    placeholder="Or type any emoji"
                    className="h-8"
                    aria-label="Custom emoji"
                  />
                  <Button type="button" variant="ghost" size="sm" onClick={() => set('icon', '')}>
                    Clear
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
            <div className="grid flex-1 gap-2">
              <Label htmlFor={fieldId('name')}>Name</Label>
              <Input
                id={fieldId('name')}
                {...invalidProps('name')}
                value={form.name}
                maxLength={HABIT_NAME_MAX}
                onChange={(e) => set('name', e.target.value)}
                placeholder="e.g. Read 20 pages"
                autoFocus={!habit}
                required
              />
              <FieldError id={`${fieldId('name')}-error`} message={errors.name} />
            </div>
          </div>

          <fieldset className="grid gap-2">
            <legend className="mb-2 font-medium text-sm">Colour</legend>
            <div className="flex flex-wrap gap-2">
              {HABIT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => set('color', c)}
                  aria-label={c}
                  aria-pressed={form.color === c}
                  className={cn(
                    'size-7 rounded-full ring-offset-2 ring-offset-background outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    HABIT_COLOR_CLASSES[c].swatch,
                    form.color === c && 'ring-2 ring-foreground'
                  )}
                />
              ))}
            </div>
          </fieldset>

          <Field label="Why it matters (optional)" htmlFor={`${id}-desc`}>
            <Textarea
              id={`${id}-desc`}
              value={form.description}
              maxLength={HABIT_DESCRIPTION_MAX}
              onChange={(e) => set('description', e.target.value)}
              rows={2}
              placeholder="A reminder for the days motivation is low"
            />
          </Field>

          <fieldset className="grid gap-3">
            <legend className="mb-2 font-medium text-sm">Track it as</legend>
            <ToggleGroup
              type="single"
              variant="outline"
              value={form.type}
              onValueChange={(v) => v && set('type', v as HabitType)}
              className="w-full"
            >
              <ToggleGroupItem value="boolean" className="flex-1">
                Done or not
              </ToggleGroupItem>
              <ToggleGroupItem value="numeric" className="flex-1">
                An amount
              </ToggleGroupItem>
            </ToggleGroup>
            {form.type === 'numeric' && (
              <div className="grid grid-cols-3 gap-2">
                <Field label="Daily goal" htmlFor={fieldId('target')} error={errors.target}>
                  <Input
                    id={fieldId('target')}
                    {...invalidProps('target')}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="any"
                    value={form.targetValue}
                    onChange={(e) => set('targetValue', e.target.value)}
                    placeholder="8"
                  />
                </Field>
                <Field label="Unit" htmlFor={`${id}-unit`}>
                  <Input
                    id={`${id}-unit`}
                    value={form.unit}
                    maxLength={HABIT_UNIT_MAX}
                    onChange={(e) => set('unit', e.target.value)}
                    placeholder="glasses"
                  />
                </Field>
                <Field label="Step" htmlFor={fieldId('step')} error={errors.step}>
                  <Input
                    id={fieldId('step')}
                    {...invalidProps('step')}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="any"
                    value={form.stepValue}
                    onChange={(e) => set('stepValue', e.target.value)}
                  />
                </Field>
              </div>
            )}
          </fieldset>

          <fieldset className="grid gap-3">
            <legend className="mb-2 font-medium text-sm">How often</legend>
            <ToggleGroup
              type="single"
              variant="outline"
              value={form.frequencyType}
              onValueChange={(v) => v && set('frequencyType', v as HabitFrequency)}
              className="w-full"
            >
              <ToggleGroupItem value="daily" className="flex-1">
                Every day
              </ToggleGroupItem>
              <ToggleGroupItem value="specific_days" className="flex-1">
                Some days
              </ToggleGroupItem>
              <ToggleGroupItem value="times_per_week" className="flex-1">
                X a week
              </ToggleGroupItem>
            </ToggleGroup>
            {form.frequencyType === 'specific_days' && (
              <ToggleGroup
                type="multiple"
                variant="outline"
                value={form.weekdays.map(String)}
                onValueChange={(v) => set('weekdays', v.map(Number))}
                id={fieldId('weekdays')}
                aria-label="Days of the week"
                {...invalidProps('weekdays')}
                className="w-full"
              >
                {WEEK_ORDER.map((d) => (
                  <ToggleGroupItem
                    key={d}
                    value={String(d)}
                    className="flex-1 px-0"
                    aria-label={WEEKDAY_SHORT[d]}
                  >
                    {WEEKDAY_SHORT[d]?.slice(0, 2)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            )}
            {form.frequencyType === 'specific_days' && (
              <FieldError id={`${fieldId('weekdays')}-error`} message={errors.weekdays} />
            )}
            {form.frequencyType === 'times_per_week' && (
              <div className="flex items-center gap-2 text-sm">
                <Select
                  value={String(form.timesPerWeek)}
                  onValueChange={(v) => set('timesPerWeek', Number(v))}
                >
                  <SelectTrigger className="w-20" aria-label="Times per week">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                      <SelectItem key={n} value={String(n)}>
                        {n}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                times a week, any days
              </div>
            )}
          </fieldset>

          <fieldset className="grid gap-2">
            <legend className="mb-2 font-medium text-sm">Time of day</legend>
            <ToggleGroup
              type="single"
              variant="outline"
              value={form.timeOfDay}
              onValueChange={(v) => v && set('timeOfDay', v as HabitTimeOfDay)}
              className="w-full flex-wrap"
            >
              {HABIT_TIMES_OF_DAY.map((t) => (
                <ToggleGroupItem key={t} value={t} className="flex-1">
                  {HABIT_TIME_OF_DAY_LABELS[t]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </fieldset>

          <Field
            label="Category (optional)"
            htmlFor={`${id}-category`}
            hint="Lets you filter your day, e.g. Health or Work."
          >
            <Input
              id={`${id}-category`}
              list={`${id}-categories`}
              value={form.category}
              maxLength={HABIT_CATEGORY_MAX}
              onChange={(e) => set('category', e.target.value)}
              autoComplete="off"
            />
            <datalist id={`${id}-categories`}>
              {categories.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </Field>

          <Field
            label="Start date"
            htmlFor={`${id}-start`}
            hint="Days before this are neither due nor missed."
          >
            <Input
              id={`${id}-start`}
              type="date"
              value={form.startDate}
              onChange={(e) => e.target.value && set('startDate', e.target.value)}
            />
          </Field>

          <div className="grid gap-3 rounded-xl border border-border p-3">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor={`${id}-reminder`} className="text-sm">
                Remind me
              </Label>
              <Switch
                id={`${id}-reminder`}
                checked={form.reminderOn}
                onCheckedChange={(v) => set('reminderOn', v)}
              />
            </div>
            {form.reminderOn && (
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">
                  Only on scheduled days it isn’t done yet, at
                </span>
                <Select value={form.reminderTime} onValueChange={(v) => set('reminderTime', v)}>
                  <SelectTrigger className="w-28" aria-label="Reminder time">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {HOURS.map((h) => (
                      <SelectItem key={h} value={h}>
                        {formatReminder(h)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </form>

        <SheetFooter className="sticky bottom-0 flex-row justify-end border-t border-border bg-popover">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form={`${id}-form`} disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            {habit ? 'Save changes' : 'Create habit'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
