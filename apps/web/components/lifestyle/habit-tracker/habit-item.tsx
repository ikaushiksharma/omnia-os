'use client'

import { Check, MoreHorizontal, Plus, X, StickyNote, ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Habit, useHabitStore } from '@/lib/store/habits-store'
import HabitAnalytics from './habit-analytics'

interface HabitItemProps {
  habit: Habit
  selectedDate: string
}

export default function HabitItem({ habit, selectedDate }: HabitItemProps) {
  const { logs, addLog, updateLog, deleteHabit } = useHabitStore()
  const [showOptions, setShowOptions] = useState(false)
  const [showAnalytics, setShowAnalytics] = useState(false)
  const [showNoteInput, setShowNoteInput] = useState(false)
  const [noteText, setNoteText] = useState('')
  const menuRef = useRef<HTMLDivElement>(null)
  const noteRef = useRef<HTMLTextAreaElement>(null)

  const log = logs.find((l) => l.habitId === habit.id && l.date === selectedDate)
  const isCompleted = log?.status === 'completed'
  const isSkipped = log?.status === 'skipped'
  const isFailed = log?.status === 'failed'
  const currentValue = log?.value || 0
  const targetValue = habit.targetValue || 1
  const progressPercent = Math.min(100, (currentValue / targetValue) * 100)

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowOptions(false)
      }
    }
    if (showOptions) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showOptions])

  // Focus note textarea when shown
  useEffect(() => {
    if (showNoteInput && noteRef.current) {
      noteRef.current.focus()
    }
  }, [showNoteInput])

  const handleToggleBoolean = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (isCompleted) {
      if (log) updateLog(log.id, { status: 'failed' })
    } else {
      addLog({ habitId: habit.id, date: selectedDate, status: 'completed' })
    }
    setShowOptions(false)
    setShowNoteInput(false)
  }

  const handleIncrement = (e: React.MouseEvent) => {
    e.stopPropagation()
    const newVal = currentValue + 1
    const newStatus = newVal >= targetValue ? 'completed' : 'failed'
    if (log) {
      updateLog(log.id, { value: newVal, status: newStatus })
    } else {
      addLog({ habitId: habit.id, date: selectedDate, status: newStatus, value: newVal })
    }
  }

  const handleSkip = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (log) {
      updateLog(log.id, { status: 'skipped' })
    } else {
      addLog({ habitId: habit.id, date: selectedDate, status: 'skipped' })
    }
    setShowOptions(false)
  }

  const handleSaveNote = () => {
    if (!noteText.trim()) {
      setShowNoteInput(false)
      return
    }
    if (log) {
      updateLog(log.id, { note: noteText.trim() })
    } else {
      addLog({ habitId: habit.id, date: selectedDate, status: 'failed', note: noteText.trim() })
    }
    setShowNoteInput(false)
  }

  const openNoteInput = (e: React.MouseEvent) => {
    e.stopPropagation()
    setShowOptions(false)
    setNoteText(log?.note || '')
    setShowNoteInput(true)
  }

  const statusColor = isCompleted
    ? 'border-emerald-500/30 bg-emerald-500/5'
    : isSkipped
      ? 'border-border opacity-50'
      : isFailed
        ? 'border-destructive/20 bg-destructive/5'
        : 'border-border bg-card'

  return (
    <div className="group">
      {/* Main Card */}
      <div
        onClick={() => setShowAnalytics(true)}
        className={`relative flex items-center gap-3 p-4 glass-tier-2 border rounded-xl cursor-pointer transition-all duration-200 hover:shadow-md ${statusColor}`}
      >
        {/* Status Indicator Strip */}
        {isCompleted && (
          <div className="absolute left-0 top-3 bottom-3 w-0.5 bg-emerald-500 rounded-full" />
        )}
        {isFailed && (
          <div className="absolute left-0 top-3 bottom-3 w-0.5 bg-destructive/60 rounded-full" />
        )}

        {/* Completion Button */}
        {habit.type === 'boolean' ? (
          <button
            onClick={handleToggleBoolean}
            aria-label={isCompleted ? 'Mark incomplete' : 'Mark complete'}
            className={`flex-shrink-0 w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
              isCompleted
                ? 'bg-emerald-500 border-emerald-500 text-white scale-105 shadow-sm shadow-emerald-500/30'
                : isSkipped
                  ? 'border-muted-foreground/30 bg-transparent text-muted-foreground/30'
                  : 'border-muted-foreground/40 bg-transparent hover:border-primary hover:bg-primary/10 text-transparent hover:text-primary'
            }`}
          >
            <Check size={14} strokeWidth={3} />
          </button>
        ) : (
          <button
            onClick={handleIncrement}
            disabled={isCompleted || isSkipped}
            aria-label="Increment value"
            className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-all ${
              isCompleted
                ? 'bg-emerald-500 text-white'
                : isSkipped
                  ? 'bg-muted text-muted-foreground'
                  : 'bg-primary/15 text-primary hover:bg-primary/25'
            }`}
          >
            {isCompleted ? <Check size={14} strokeWidth={3} /> : <Plus size={14} />}
          </button>
        )}

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p
            className={`text-sm font-medium truncate transition-colors ${
              isSkipped
                ? 'text-muted-foreground line-through'
                : isCompleted
                  ? 'text-foreground'
                  : 'text-foreground'
            }`}
          >
            {habit.name}
          </p>

          {habit.type === 'numeric' && !isSkipped && (
            <div className="mt-1.5 flex items-center gap-2">
              <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ease-out rounded-full ${isCompleted ? 'bg-emerald-500' : 'bg-primary'}`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                {currentValue}/{targetValue}
              </span>
            </div>
          )}

          {/* Existing note preview */}
          {log?.note && !showNoteInput && (
            <p className="mt-1 text-[11px] text-muted-foreground italic truncate">"{log.note}"</p>
          )}
        </div>

        {/* Actions */}
        <div
          className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Add/view note button */}
          <button
            onClick={openNoteInput}
            aria-label="Add note"
            className={`p-1.5 rounded-lg transition-colors ${
              log?.note
                ? 'text-primary bg-primary/10'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <StickyNote size={14} />
          </button>

          {/* More options */}
          <div className="relative" ref={menuRef}>
            <button
              onClick={(e) => {
                e.stopPropagation()
                setShowOptions(!showOptions)
              }}
              className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
            >
              <MoreHorizontal size={16} />
            </button>

            {showOptions && (
              <div className="absolute right-0 top-full mt-1 w-36 glass-tier-3 rounded-xl border border-border shadow-lg overflow-hidden z-20 animate-in fade-in-0 slide-in-from-top-1 duration-100">
                <button
                  onClick={handleSkip}
                  className="w-full text-left px-3 py-2 text-sm text-foreground hover:bg-accent transition-colors"
                >
                  Mark as Skipped
                </button>
                {log && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      updateLog(log.id, { status: 'failed', value: 0, note: undefined })
                      setShowOptions(false)
                    }}
                    className="w-full text-left px-3 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    Reset
                  </button>
                )}
                <div className="h-px bg-border" />
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setShowOptions(false)
                    deleteHabit(habit.id)
                  }}
                  className="w-full text-left px-3 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                >
                  Delete Habit
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Note Input */}
      {showNoteInput && (
        <div
          className="mt-1 p-3 glass-tier-2 border border-primary/30 rounded-xl animate-in fade-in-0 slide-in-from-top-2 duration-150"
          onClick={(e) => e.stopPropagation()}
        >
          <textarea
            ref={noteRef}
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && e.metaKey) handleSaveNote()
              if (e.key === 'Escape') setShowNoteInput(false)
            }}
            placeholder="Add a quick note... (⌘+Enter to save)"
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground resize-none outline-none leading-relaxed"
            rows={2}
          />
          <div className="flex justify-end gap-2 mt-2">
            <button
              onClick={() => setShowNoteInput(false)}
              className="px-3 py-1 text-xs text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveNote}
              className="px-3 py-1 bg-primary text-primary-foreground text-xs font-medium rounded-lg hover:opacity-90 transition-opacity"
            >
              Save Note
            </button>
          </div>
        </div>
      )}

      {/* Analytics Modal */}
      {showAnalytics && (
        <HabitAnalytics
          habit={habit}
          todayDateStr={selectedDate}
          onClose={() => setShowAnalytics(false)}
        />
      )}
    </div>
  )
}
