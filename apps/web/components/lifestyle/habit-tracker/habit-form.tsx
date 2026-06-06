'use client'

import { X } from 'lucide-react'
import { useState } from 'react'
import { FrequencyType, HabitType, TimeOfDay, useHabitStore } from '@/lib/store/habits-store'

interface HabitFormProps {
  onClose: () => void
}

const DAYS_OF_WEEK = [
  { label: 'S', value: 0 },
  { label: 'M', value: 1 },
  { label: 'T', value: 2 },
  { label: 'W', value: 3 },
  { label: 'T', value: 4 },
  { label: 'F', value: 5 },
  { label: 'S', value: 6 }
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    const freqVals =
      frequencyType === 'daily'
        ? []
        : frequencyType === 'specific_days'
          ? frequencyValuesDays
          : frequencyValuesTimes

    addHabit({
      name: name.trim(),
      type,
      targetValue: type === 'numeric' ? targetValue : undefined,
      frequencyType,
      frequencyValues: freqVals,
      timeOfDay
    })
    onClose()
  }

  const toggleDay = (day: number) => {
    setFrequencyValuesDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-zinc-900 rounded-3xl sm:rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in slide-in-from-bottom-8 sm:slide-in-from-bottom-0 sm:zoom-in-95">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-zinc-800">
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">New Habit</h2>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-6">
          {/* Name */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              I want to...
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Read 30 pages, Drink water"
              className="w-full px-4 py-3 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all dark:text-slate-100 placeholder:text-slate-400"
              autoFocus
              required
            />
          </div>

          {/* Type */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              How to track it?
            </label>
            <div className="flex p-1 bg-slate-100 dark:bg-zinc-800/80 rounded-xl">
              <button
                type="button"
                onClick={() => setType('boolean')}
                className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${type === 'boolean' ? 'bg-white dark:bg-zinc-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'}`}
              >
                Yes/No
              </button>
              <button
                type="button"
                onClick={() => setType('numeric')}
                className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${type === 'numeric' ? 'bg-white dark:bg-zinc-700 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'}`}
              >
                Measurable
              </button>
            </div>

            {type === 'numeric' && (
              <div className="flex items-center space-x-3 mt-3 animate-in slide-in-from-top-2">
                <span className="text-sm text-slate-500">Target daily value:</span>
                <input
                  type="number"
                  min="1"
                  value={targetValue}
                  onChange={(e) => setTargetValue(parseInt(e.target.value) || 1)}
                  className="w-20 px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                />
              </div>
            )}
          </div>

          {/* Frequency */}
          <div className="space-y-3">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              How often?
            </label>
            <select
              value={frequencyType}
              onChange={(e) => setFrequencyType(e.target.value as FrequencyType)}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 dark:text-slate-100 appearance-none"
            >
              <option value="daily">Everyday</option>
              <option value="specific_days">Specific Days</option>
              <option value="times_per_week">Times per Week</option>
            </select>

            {frequencyType === 'specific_days' && (
              <div className="flex justify-between mt-3 animate-in slide-in-from-top-2">
                {DAYS_OF_WEEK.map((day) => (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => toggleDay(day.value)}
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-all ${
                      frequencyValuesDays.includes(day.value)
                        ? 'bg-blue-500 text-white shadow-md'
                        : 'bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {day.label}
                  </button>
                ))}
              </div>
            )}

            {frequencyType === 'times_per_week' && (
              <div className="flex items-center space-x-3 mt-3 animate-in slide-in-from-top-2">
                <input
                  type="number"
                  min="1"
                  max="7"
                  value={frequencyValuesTimes}
                  onChange={(e) => setFrequencyValuesTimes(parseInt(e.target.value) || 1)}
                  className="w-20 px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                />
                <span className="text-sm text-slate-500">times per week</span>
              </div>
            )}
          </div>

          {/* Time of Day */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Time of Day
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(['morning', 'afternoon', 'evening', 'anytime'] as TimeOfDay[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTimeOfDay(t)}
                  className={`px-3 py-2 text-xs font-medium uppercase tracking-wider rounded-lg border transition-all ${
                    timeOfDay === t
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400'
                      : 'border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-500 dark:text-slate-400 hover:border-slate-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={!name.trim()}
            className="w-full py-4 mt-4 bg-slate-900 dark:bg-slate-50 text-white dark:text-slate-900 rounded-xl font-semibold shadow-md hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            Create Habit
          </button>
        </form>
      </div>
    </div>
  )
}
