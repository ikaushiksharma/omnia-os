'use client'

import { X, Zap } from 'lucide-react'
import { useRef, useState } from 'react'
import { FrequencyType, HabitType, TimeOfDay, useHabitStore } from '@/lib/store/habits-store'

interface HabitFormProps {
  onClose: () => void
}

const DAYS_OF_WEEK = [
  { label: 'Su', value: 0 },
  { label: 'Mo', value: 1 },
  { label: 'Tu', value: 2 },
  { label: 'We', value: 3 },
  { label: 'Th', value: 4 },
  { label: 'Fr', value: 5 },
  { label: 'Sa', value: 6 }
]

const TIME_OPTIONS: { value: TimeOfDay; label: string; emoji: string }[] = [
  { value: 'morning', label: 'Morning', emoji: '🌅' },
  { value: 'afternoon', label: 'Afternoon', emoji: '☀️' },
  { value: 'evening', label: 'Evening', emoji: '🌙' },
  { value: 'anytime', label: 'Anytime', emoji: '⚡' }
]

export default function HabitForm({ onClose }: HabitFormProps) {
  const { addHabit } = useHabitStore()

  const [name, setName] = useState('')
  const [type, setType] = useState<HabitType>('boolean')
  const [targetValue, setTargetValue] = useState<number>(1)
  const [frequencyType, setFrequencyType] = useState<FrequencyType>('daily')
  const [frequencyValuesDays, setFrequencyValuesDays] = useState<number[]>([1, 2, 3, 4, 5])
  const [frequencyValuesTimes, setFrequencyValuesTimes] = useState<number>(3)
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('anytime')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || isLoading) return

    const freqVals =
      frequencyType === 'daily'
        ? []
        : frequencyType === 'specific_days'
          ? frequencyValuesDays
          : frequencyValuesTimes

    setIsLoading(true)
    await addHabit({
      name: name.trim(),
      type,
      targetValue: type === 'numeric' ? targetValue : undefined,
      frequencyType,
      frequencyValues: freqVals,
      timeOfDay
    })
    setIsLoading(false)
    onClose()
  }

  const toggleDay = (day: number) => {
    setFrequencyValuesDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in-0 duration-200">
      <div className="glass-tier-3 border border-glass-border w-full max-w-md rounded-2xl sm:rounded-2xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center">
              <Zap size={14} className="text-primary" />
            </div>
            <h2 className="text-base font-semibold text-foreground">New Habit</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {/* Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              I want to...
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Read 30 pages, Drink water"
              className="w-full px-3 py-2.5 bg-input/50 border border-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition-all"
              autoFocus
              required
            />
          </div>

          {/* Type */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Track as
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: 'boolean' as HabitType, label: 'Yes / No', desc: 'Did you do it?' },
                { value: 'numeric' as HabitType, label: 'Measurable', desc: 'Count or measure' }
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setType(opt.value)}
                  className={`p-3 text-left rounded-xl border transition-all ${
                    type === opt.value
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-card text-foreground hover:border-primary/40'
                  }`}
                >
                  <p className="text-xs font-semibold">{opt.label}</p>
                  <p
                    className={`text-[11px] mt-0.5 ${type === opt.value ? 'text-primary/70' : 'text-muted-foreground'}`}
                  >
                    {opt.desc}
                  </p>
                </button>
              ))}
            </div>

            {type === 'numeric' && (
              <div className="flex items-center gap-3 mt-2 p-3 bg-muted/50 rounded-lg animate-in fade-in-0 slide-in-from-top-1">
                <span className="text-sm text-muted-foreground flex-1">Daily target</span>
                <input
                  type="number"
                  min="1"
                  value={targetValue}
                  onChange={(e) => setTargetValue(parseInt(e.target.value) || 1)}
                  className="w-16 px-2 py-1.5 bg-input border border-border rounded-lg text-sm text-center font-medium text-foreground outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            )}
          </div>

          {/* Frequency */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              How often?
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: 'daily' as FrequencyType, label: 'Every day' },
                { value: 'specific_days' as FrequencyType, label: 'Specific days' },
                { value: 'times_per_week' as FrequencyType, label: 'Times / week' }
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFrequencyType(opt.value)}
                  className={`py-2 px-2 text-xs font-medium rounded-lg border transition-all ${
                    frequencyType === opt.value
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-card text-foreground hover:border-primary/40'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {frequencyType === 'specific_days' && (
              <div className="flex justify-between gap-1 mt-2 animate-in fade-in-0 slide-in-from-top-1">
                {DAYS_OF_WEEK.map((day) => (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => toggleDay(day.value)}
                    className={`flex-1 h-8 rounded-lg flex items-center justify-center text-xs font-semibold transition-all ${
                      frequencyValuesDays.includes(day.value)
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:bg-accent'
                    }`}
                  >
                    {day.label}
                  </button>
                ))}
              </div>
            )}

            {frequencyType === 'times_per_week' && (
              <div className="flex items-center gap-3 mt-2 p-3 bg-muted/50 rounded-lg animate-in fade-in-0 slide-in-from-top-1">
                <span className="text-sm text-muted-foreground flex-1">Times per week</span>
                <input
                  type="number"
                  min="1"
                  max="7"
                  value={frequencyValuesTimes}
                  onChange={(e) => setFrequencyValuesTimes(parseInt(e.target.value) || 1)}
                  className="w-16 px-2 py-1.5 bg-input border border-border rounded-lg text-sm text-center font-medium text-foreground outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            )}
          </div>

          {/* Time of Day */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Time of Day
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {TIME_OPTIONS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setTimeOfDay(t.value)}
                  className={`py-2 text-xs font-medium rounded-lg border transition-all flex items-center justify-center gap-1.5 ${
                    timeOfDay === t.value
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-card text-foreground hover:border-primary/40'
                  }`}
                >
                  <span>{t.emoji}</span>
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={!name.trim() || isLoading}
            className="w-full py-3 mt-2 bg-primary text-primary-foreground rounded-xl font-semibold text-sm hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm shadow-primary/20"
          >
            {isLoading ? 'Creating...' : 'Create Habit'}
          </button>
        </form>
      </div>
    </div>
  )
}
