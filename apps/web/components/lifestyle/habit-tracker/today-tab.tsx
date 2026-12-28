'use client'

import type { Habit } from '@repo/api-client'
import { type DayKey, startOfWeekKey } from '@repo/core'
import { Button } from '@repo/ui/components/button'
import { ToggleGroup, ToggleGroupItem } from '@repo/ui/components/toggle-group'
import { useState } from 'react'
import { DateStrip } from './date-strip'
import { DayProgress } from './day-progress'
import { dayLabel, isItemDone } from './habit-display'
import { SidePanel } from './side-panel'
import { LoadError, TodayList, TodayListSkeleton } from './today-list'
import { useHabitDay, useWeekData } from './use-habit-queries'

const ALL = 'all'

export function TodayTab({
  today,
  date,
  onSelect,
  onEdit,
  onCreate
}: {
  today: DayKey
  date: DayKey
  onSelect: (d: DayKey) => void
  onEdit: (h: Habit) => void
  onCreate: () => void
}) {
  const week = useWeekData(startOfWeekKey(date))
  const day = useHabitDay(date, today)
  const [category, setCategory] = useState(ALL)
  const [hideDone, setHideDone] = useState(false)

  const habits = week.habits.data ?? []
  const items = day.data?.items ?? []
  const categories = [...new Set(items.flatMap((i) => i.habit.category ?? []))].sort()
  // A category that isn't on this day has no button to turn it off, so it doesn't filter.
  const chosen = categories.includes(category) ? category : ALL
  const shown = items.filter(
    (i) => (chosen === ALL || i.habit.category === chosen) && !(hideDone && isItemDone(i))
  )

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="grid min-w-0 gap-4">
        <div className="grid gap-3 rounded-2xl border bg-card p-3 shadow-card sm:p-4">
          <DateStrip
            selected={date}
            today={today}
            onSelect={onSelect}
            habits={week.habits.data}
            logs={week.grouped}
          />
          {day.data && <DayProgress day={day.data} />}
        </div>

        {date !== today && (
          <div className="flex items-center justify-between gap-2 rounded-lg border bg-muted px-3 py-2 text-sm">
            <span>Editing {dayLabel(date, today)}</span>
            <Button variant="ghost" size="sm" onClick={() => onSelect(today)}>
              Back to today
            </Button>
          </div>
        )}

        {items.length > 0 && (categories.length > 0 || hideDone || items.some(isItemDone)) && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            {categories.length > 0 && (
              <ToggleGroup
                type="single"
                variant="outline"
                size="sm"
                value={chosen}
                onValueChange={(v) => setCategory(v || ALL)}
                aria-label="Category"
                className="max-w-full flex-wrap"
              >
                {[ALL, ...categories].map((name) => (
                  <ToggleGroupItem key={name} value={name}>
                    {name === ALL ? 'All' : name}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            )}
            <Button
              variant={hideDone ? 'secondary' : 'ghost'}
              size="sm"
              aria-pressed={hideDone}
              onClick={() => setHideDone(!hideDone)}
              className="ml-auto"
            >
              Hide done
            </Button>
          </div>
        )}

        {day.isPending ? (
          <TodayListSkeleton />
        ) : day.isError || !day.data ? (
          <LoadError what="your habits" onRetry={() => day.refetch()} />
        ) : (
          <TodayList
            day={day.data}
            items={shown}
            hasHabits={week.habits.isPending || habits.length > 0}
            onEdit={onEdit}
            onCreate={onCreate}
          />
        )}
      </div>
      {habits.length > 0 && <SidePanel habits={habits} today={today} />}
    </div>
  )
}
