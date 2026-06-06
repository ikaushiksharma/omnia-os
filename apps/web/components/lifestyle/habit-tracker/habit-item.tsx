'use client'

import { Check, MoreHorizontal, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Habit, HabitLog, useHabitStore } from '@/lib/store/habits-store'
import HabitAnalytics from './habit-analytics'

interface HabitItemProps {
  habit: Habit
  selectedDate: string
}

export default function HabitItem({ habit, selectedDate }: HabitItemProps) {
  const { logs, addLog, updateLog } = useHabitStore()
  const [showOptions, setShowOptions] = useState(false)
  const [showAnalytics, setShowAnalytics] = useState(false)
  const [showNoteInput, setShowNoteInput] = useState(false)
  const [noteText, setNoteText] = useState('')

  // Find the log for this specific date
  const log = logs.find((l) => l.habitId === habit.id && l.date === selectedDate)

  const isCompleted = log?.status === 'completed'
  const isSkipped = log?.status === 'skipped'

  const currentValue = log?.value || 0
  const targetValue = habit.targetValue || 1
  const progressPercent = Math.min(100, (currentValue / targetValue) * 100)

  const handleToggleBoolean = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (isCompleted) {
      // Revert to undefined/failed
      if (log) {
        updateLog(log.id, { status: 'failed' })
      }
    } else {
      addLog({
        habitId: habit.id,
        date: selectedDate,
        status: 'completed',
        note: noteText || undefined
      })
    }
    setShowOptions(false)
    setShowNoteInput(false)
  }

  const handleIncrement = (e: React.MouseEvent) => {
    e.stopPropagation()
    const newVal = currentValue + 1
    const newStatus = newVal >= targetValue ? 'completed' : 'failed' // 'failed' basically means not completed yet

    if (log) {
      updateLog(log.id, { value: newVal, status: newStatus })
    } else {
      addLog({
        habitId: habit.id,
        date: selectedDate,
        status: newStatus,
        value: newVal
      })
    }
  }

  const handleSkip = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (log) {
      updateLog(log.id, { status: 'skipped' })
    } else {
      addLog({
        habitId: habit.id,
        date: selectedDate,
        status: 'skipped'
      })
    }
    setShowOptions(false)
    setShowNoteInput(true)
  }

  const handleSaveNote = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (log) {
      updateLog(log.id, { note: noteText })
    } else {
      // If no log exists but they are saving a note, we default to failed status
      addLog({
        habitId: habit.id,
        date: selectedDate,
        status: 'failed',
        note: noteText
      })
    }
    setShowNoteInput(false)
  }

  return (
    <>
      <div
        onClick={() => setShowAnalytics(true)}
        className={`group relative flex items-center justify-between p-4 bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border transition-all cursor-pointer hover:shadow-md ${
          isCompleted
            ? 'border-green-200 dark:border-green-900/30 bg-green-50/30 dark:bg-green-900/10'
            : isSkipped
              ? 'border-slate-200 dark:border-zinc-800 opacity-60'
              : 'border-transparent dark:border-zinc-800/50'
        }`}
      >
        <div className="flex-1 min-w-0 pr-4">
          <h3
            className={`text-base font-semibold truncate transition-colors ${
              isCompleted
                ? 'text-slate-900 dark:text-slate-100'
                : isSkipped
                  ? 'text-slate-400 dark:text-slate-500 line-through'
                  : 'text-slate-800 dark:text-slate-200'
            }`}
          >
            {habit.name}
          </h3>

          {habit.type === 'numeric' && !isSkipped && (
            <div className="mt-2 flex items-center space-x-3">
              <div className="flex-1 h-1.5 bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ease-out ${isCompleted ? 'bg-green-500' : 'bg-blue-500'}`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <span className="text-xs font-medium text-slate-500 w-10 text-right">
                {currentValue}/{targetValue}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center space-x-2">
          {habit.type === 'boolean' ? (
            <button
              onClick={handleToggleBoolean}
              className={`flex-shrink-0 w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                isCompleted
                  ? 'bg-green-500 border-green-500 text-white scale-105'
                  : isSkipped
                    ? 'border-slate-300 dark:border-slate-600 text-slate-300 dark:text-slate-600 bg-transparent'
                    : 'border-slate-300 dark:border-slate-600 text-transparent hover:border-blue-400 dark:hover:border-blue-500 bg-transparent'
              }`}
            >
              <Check
                size={16}
                strokeWidth={isCompleted ? 3 : 2}
                className={isCompleted ? 'scale-100' : 'scale-0 transition-transform'}
              />
            </button>
          ) : (
            <button
              onClick={handleIncrement}
              disabled={isCompleted || isSkipped}
              className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                isCompleted
                  ? 'bg-green-500 text-white'
                  : isSkipped
                    ? 'bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-slate-500'
                    : 'bg-blue-100 text-blue-600 hover:bg-blue-200 dark:bg-blue-500/20 dark:text-blue-400 dark:hover:bg-blue-500/30'
              }`}
            >
              {isCompleted ? <Check size={16} strokeWidth={3} /> : <Plus size={16} />}
            </button>
          )}

          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation()
                setShowOptions(!showOptions)
              }}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-md hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <MoreHorizontal size={18} />
            </button>

            {showOptions && (
              <div className="absolute right-0 top-full mt-1 w-32 bg-white dark:bg-zinc-800 rounded-xl shadow-lg border border-slate-100 dark:border-zinc-700 overflow-hidden z-10 animate-in fade-in slide-in-from-top-2">
                <button
                  onClick={handleSkip}
                  className="w-full text-left px-4 py-2.5 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-zinc-700/50 transition-colors"
                >
                  Mark as Skipped
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    if (log) updateLog(log.id, { status: 'failed', value: 0 })
                    setShowOptions(false)
                    setShowNoteInput(true)
                  }}
                  className="w-full text-left px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                >
                  Reset / Clear
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setShowOptions(false)
                    setShowNoteInput(true)
                    if (log?.note) setNoteText(log.note)
                  }}
                  className="w-full text-left px-4 py-2.5 text-sm text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                >
                  {log?.note ? 'Edit Note' : 'Add Note'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {showNoteInput && (
        <div className="mt-2 p-3 bg-slate-50 dark:bg-zinc-800/50 rounded-xl border border-slate-100 dark:border-zinc-800 flex items-end space-x-2 animate-in fade-in slide-in-from-top-1">
          <textarea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Add a quick note (e.g. Felt too tired today)"
            className="flex-1 bg-transparent border-0 outline-none text-sm resize-none"
            rows={2}
          />
          <button
            onClick={handleSaveNote}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg transition-colors"
          >
            Save
          </button>
        </div>
      )}

      {showAnalytics && (
        <HabitAnalytics
          habit={habit}
          todayDateStr={selectedDate}
          onClose={() => setShowAnalytics(false)}
        />
      )}
    </>
  )
}
