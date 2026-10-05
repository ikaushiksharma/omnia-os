'use client'

import type { Habit } from '@repo/api-client'
import { addDaysKey, type DayKey, dayKeyToLocalDate, minDayKey, startOfWeekKey } from '@repo/core'
import { Button } from '@repo/ui/components/button'
import { PageHeader, pageGutter } from '@repo/ui/components/page-header'
import { Skeleton } from '@repo/ui/components/skeleton'
import { EmptyState } from '@repo/ui/components/state'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@repo/ui/components/tabs'
import {
  BarChart3,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  Plus,
  Settings2
} from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { useToday } from '@/lib/hooks/use-today'
import { AnalyticsTab } from './analytics/analytics-tab'
import { DateStrip } from './date-strip'
import { dayLabel } from './habit-display'
import { HabitSheet } from './habit-sheet'
import { ManageHabitsSheet } from './manage-habits-sheet'
import { ReminderSettingsDialog } from './reminder-settings-dialog'
import { LoadError, TodayList, TodayListSkeleton } from './today-list'
import { useHabitDay, useWeekData } from './use-habit-queries'
import { WeekGrid } from './week-grid'

const TABS = ['today', 'week', 'insights'] as const
type Tab = (typeof TABS)[number]

function TodayTab({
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
  const hasHabits = week.habits.isPending || (week.habits.data?.length ?? 0) > 0

  return (
    <div className="grid gap-4">
      <DateStrip
        selected={date}
        today={today}
        onSelect={onSelect}
        habits={week.habits.data}
        logs={week.grouped}
      />
      {date !== today && (
        <div className="flex items-center justify-between gap-2 rounded-lg border bg-muted px-3 py-2 text-sm">
          <span>Editing {dayLabel(date, today)}</span>
          <Button variant="ghost" size="sm" onClick={() => onSelect(today)}>
            Back to today
          </Button>
        </div>
      )}
      {day.isPending ? (
        <TodayListSkeleton />
      ) : day.isError || !day.data ? (
        <LoadError what="your habits" onRetry={() => day.refetch()} />
      ) : (
        <TodayList day={day.data} hasHabits={hasHabits} onEdit={onEdit} onCreate={onCreate} />
      )}
    </div>
  )
}

function WeekTab({ today, onCreate }: { today: DayKey; onCreate: () => void }) {
  const [weekStart, setWeekStart] = useState(() => startOfWeekKey(today))
  const { habits, logs, grouped } = useWeekData(weekStart)
  const end = addDaysKey(weekStart, 6)
  const fmt = (d: DayKey) =>
    dayKeyToLocalDate(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  const isCurrent = weekStart === startOfWeekKey(today)

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setWeekStart(addDaysKey(weekStart, -7))}
          aria-label="Previous week"
        >
          <ChevronLeft />
        </Button>
        <div className="text-center">
          <p className="font-medium text-sm">
            {fmt(weekStart)} - {fmt(end)}
          </p>
          {!isCurrent && (
            <Button
              variant="link"
              size="xs"
              className="h-auto py-0.5"
              onClick={() => setWeekStart(startOfWeekKey(today))}
            >
              This week
            </Button>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setWeekStart(minDayKey(addDaysKey(weekStart, 7), startOfWeekKey(today)))}
          disabled={isCurrent}
          aria-label="Next week"
        >
          <ChevronRight />
        </Button>
      </div>
      {habits.isPending || logs.isPending ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : habits.isError || logs.isError ? (
        <LoadError
          what="this week"
          onRetry={() => {
            void habits.refetch()
            void logs.refetch()
          }}
        />
      ) : (habits.data ?? []).length === 0 ? (
        <EmptyState
          icon={CalendarRange}
          title="No habits yet"
          description="Create a habit to see your week at a glance."
          action={<Button onClick={onCreate}>Create a habit</Button>}
          className="rounded-xl border border-dashed"
        />
      ) : (
        <WeekGrid weekStart={weekStart} today={today} habits={habits.data ?? []} logs={grouped} />
      )}
    </div>
  )
}

export function HabitTrackerView() {
  const today = useToday()
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const tabParam = params.get('tab')
  const tab: Tab = TABS.includes(tabParam as Tab) ? (tabParam as Tab) : 'today'
  const [selected, setSelected] = useState<DayKey | null>(null)
  const [sheet, setSheet] = useState<{ open: boolean; habit: Habit | null }>({
    open: false,
    habit: null
  })
  const [manageOpen, setManageOpen] = useState(false)

  const setTab = (next: string) => {
    const search = new URLSearchParams(params.toString())
    if (next === 'today') search.delete('tab')
    else search.set('tab', next)
    const qs = search.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }
  const openCreate = () => setSheet({ open: true, habit: null })
  const openEdit = (habit: Habit) => {
    setManageOpen(false)
    setSheet({ open: true, habit })
  }

  if (!today) {
    return (
      <div className="mx-auto grid w-full max-w-3xl gap-4 px-4 py-6 sm:px-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-10 w-full" />
        <TodayListSkeleton />
      </div>
    )
  }
  const date = selected && selected <= today ? selected : today

  return (
    <div className="mx-auto w-full max-w-3xl pb-24">
      <PageHeader
        title="Habits"
        description={dayKeyToLocalDate(today).toLocaleDateString(undefined, {
          weekday: 'long',
          month: 'long',
          day: 'numeric'
        })}
        actions={
          <>
            <ReminderSettingsDialog />
            <Button
              variant="outline"
              size="icon"
              onClick={() => setManageOpen(true)}
              aria-label="Manage habits"
            >
              <Settings2 />
            </Button>
            <Button onClick={openCreate} className="hidden sm:inline-flex">
              <Plus /> New habit
            </Button>
          </>
        }
      />

      <div className={pageGutter}>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full sm:w-fit">
            <TabsTrigger value="today">
              <ListChecks /> Today
            </TabsTrigger>
            <TabsTrigger value="week">
              <CalendarRange /> Week
            </TabsTrigger>
            <TabsTrigger value="insights">
              <BarChart3 /> Insights
            </TabsTrigger>
          </TabsList>
          <TabsContent value="today">
            <TodayTab
              today={today}
              date={date}
              onSelect={setSelected}
              onEdit={openEdit}
              onCreate={openCreate}
            />
          </TabsContent>
          <TabsContent value="week">
            <WeekTab today={today} onCreate={openCreate} />
          </TabsContent>
          <TabsContent value="insights">
            <AnalyticsTab today={today} />
          </TabsContent>
        </Tabs>
      </div>

      {/* Thumb-reachable create button on phones. */}
      <Button
        onClick={openCreate}
        size="icon-lg"
        className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-20 size-14 rounded-full shadow-lg sm:hidden"
        aria-label="New habit"
      >
        <Plus className="size-6" />
      </Button>

      <HabitSheet
        open={sheet.open}
        onOpenChange={(open) => setSheet((s) => ({ ...s, open }))}
        habit={sheet.habit}
        today={today}
      />
      <ManageHabitsSheet open={manageOpen} onOpenChange={setManageOpen} onEdit={openEdit} />
    </div>
  )
}
