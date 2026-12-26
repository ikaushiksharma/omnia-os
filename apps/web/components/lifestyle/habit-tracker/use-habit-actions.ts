'use client'

import {
  ApiError,
  type CreateHabitInput,
  type DashboardData,
  type Habit,
  type HabitDay,
  type HabitDayItem,
  type HabitLog,
  type HabitLogResult,
  type HabitReminder,
  type HabitStatsResponse,
  habitsApi,
  type UpdateHabitInput,
  type UpsertLogInput
} from '@repo/api-client'
import {
  type DayKey,
  deriveLogStatus,
  isMilestone,
  isSatisfied,
  nextMilestone,
  outcomeOn,
  type WeeklyProgress
} from '@repo/core'
import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { isItemDone, streakLabel } from './habit-display'
import { dashboardKey, habitKeys } from './habits-keys'

export function errorMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback
}

// ── Predicting a log write ────────────────────────────────────────────────────

export type LogAction = { kind: 'set'; input: UpsertLogInput } | { kind: 'clear' }

/** Mirrors HabitLogsService.upsert so the optimistic row matches what the server will store. */
export function predictLog(
  habit: Habit,
  current: HabitLog | null,
  date: DayKey,
  action: LogAction
): HabitLog | null {
  if (action.kind === 'clear') return null
  const { input } = action
  const note = input.note !== undefined ? input.note?.trim() || null : (current?.note ?? null)
  const hasValue = input.value !== undefined && input.value !== null
  if (input.status === undefined && !hasValue) return current ? { ...current, note } : null

  const numeric = habit.type === 'numeric'
  let value = numeric ? (hasValue ? (input.value as number) : (current?.value ?? null)) : null
  if (numeric && !hasValue && input.status === 'completed') {
    value = Math.max(current?.value ?? 0, habit.targetValue ?? 0) || null
  }
  const status = deriveLogStatus(habit, { status: input.status, value })
  if (!status) return null
  return { habitId: habit.id, date, status, value, note, updatedAt: new Date().toISOString() }
}

// ── Cache patching ────────────────────────────────────────────────────────────
// A log for one habit/day can be on screen in three places at once: a day feed (Today tab),
// a logs range (Week tab, detail calendar) and the dashboard card. Every write patches all of
// them so nothing goes stale while the request is in flight.

function adjustWeekly(
  habit: Habit,
  weekly: WeeklyProgress | null,
  before: HabitLog | null,
  after: HabitLog | null
): WeeklyProgress | null {
  if (!weekly) return weekly
  const delta =
    Number(isSatisfied(habit, after ?? undefined)) - Number(isSatisfied(habit, before ?? undefined))
  if (delta === 0) return weekly
  const done = Math.max(0, weekly.done + delta)
  const state = done >= weekly.target ? 'met' : weekly.state === 'met' ? 'on_track' : weekly.state
  return { ...weekly, done, state }
}

function patchItem(
  item: HabitDayItem,
  log: HabitLog | null,
  date: DayKey,
  today: DayKey,
  result?: HabitLogResult
): HabitDayItem {
  const outcome =
    result?.outcome ?? outcomeOn(item.habit, new Map(log ? [[date, log]] : []), date, today)
  const weekly = result ? result.weekly : adjustWeekly(item.habit, item.weekly, item.log, log)
  const needsAttention =
    date === today && (outcome === 'pending' || outcome === 'partial') && weekly?.state !== 'met'
  return { ...item, log, outcome, weekly, needsAttention, streak: result?.streak ?? item.streak }
}

function summarizeItems(items: HabitDayItem[]): HabitDay['summary'] {
  const counted = items.filter((i) => i.outcome !== 'skipped')
  return {
    total: counted.length,
    done: counted.filter(isItemDone).length,
    remaining: items.filter((i) => i.needsAttention).length
  }
}

/** Applies a log (or its absence) for `habit` on `date` everywhere it is cached. */
function applyLog(
  qc: QueryClient,
  habit: Habit,
  date: DayKey,
  log: HabitLog | null,
  result?: HabitLogResult
): { inDayFeed: boolean } {
  let inDayFeed = false
  for (const [key, day] of qc.getQueriesData<HabitDay>({ queryKey: habitKeys.days })) {
    if (!day) continue
    let touched = false
    const items = day.items.map((item) => {
      if (item.habit.id !== habit.id) return item
      if (day.date === date) {
        touched = inDayFeed = true
        return patchItem(item, log, date, day.today, result)
      }
      // Streaks are "as of today", so the same number shows on every date's feed.
      if (result) {
        touched = true
        return { ...item, streak: result.streak }
      }
      return item
    })
    if (touched) qc.setQueryData<HabitDay>(key, { ...day, items, summary: summarizeItems(items) })
  }

  qc.setQueriesData<DashboardData>({ queryKey: dashboardKey }, (data) => {
    if (!data?.habits || data.habits.date !== date) return data
    const items = data.habits.items.map((item) =>
      item.habit.id === habit.id ? patchItem(item, log, date, data.habits.date, result) : item
    )
    const summary = summarizeItems(items)
    return {
      ...data,
      habits: {
        ...data.habits,
        items,
        dueToday: summary.total,
        completedToday: summary.done
      }
    }
  })

  for (const [key, logs] of qc.getQueriesData<HabitLog[]>({ queryKey: habitKeys.allLogs })) {
    const [, , from, to] = key as readonly [string, string, DayKey, DayKey]
    if (!logs || date < from || date > to) continue
    const rest = logs.filter((l) => !(l.habitId === habit.id && l.date === date))
    qc.setQueryData<HabitLog[]>(key, log ? [...rest, log] : rest)
  }

  // The detail page's month calendar and journal.
  qc.setQueriesData<HabitStatsResponse>({ queryKey: habitKeys.statsFor(habit.id) }, (stats) => {
    if (!stats || date < stats.from || date > stats.to) return stats
    const outcome =
      result?.outcome ?? outcomeOn(habit, new Map(log ? [[date, log]] : []), date, stats.today)
    const journal = stats.journal.filter((j) => j.date !== date)
    if (log?.note) journal.push(log)
    journal.sort((a, b) => (a.date < b.date ? 1 : -1))
    return {
      ...stats,
      outcomes: { ...stats.outcomes, [date]: outcome },
      journal,
      stats: result ? { ...stats.stats, currentStreak: result.streak } : stats.stats
    }
  })
  return { inDayFeed }
}

/** The log currently shown for a habit/day, from whichever cache has it. */
function cachedLog(qc: QueryClient, habitId: string, date: DayKey): HabitLog | null {
  for (const [, day] of qc.getQueriesData<HabitDay>({ queryKey: habitKeys.days })) {
    const item = day?.date === date ? day.items.find((i) => i.habit.id === habitId) : undefined
    if (item) return item.log
  }
  for (const [key, logs] of qc.getQueriesData<HabitLog[]>({ queryKey: habitKeys.allLogs })) {
    const [, , from, to] = key as readonly [string, string, DayKey, DayKey]
    if (logs && date >= from && date <= to) {
      return logs.find((l) => l.habitId === habitId && l.date === date) ?? null
    }
  }
  for (const [, dash] of qc.getQueriesData<DashboardData>({ queryKey: dashboardKey })) {
    const item =
      dash?.habits?.date === date
        ? dash.habits.items.find((i) => i.habit.id === habitId)
        : undefined
    if (item) return item.log
  }
  return null
}

// Only the newest write for a habit/day may reconcile or roll back; older responses that land
// while a newer optimistic value is showing are ignored.
const latestWrite = new Map<string, number>()
let writeSeq = 0

/**
 * Log writes for one habit. Mutations share a scope per habit, so rapid taps on a stepper are
 * sent in order and the server never sees them out of sequence.
 */
export function useHabitLog(habit: Habit) {
  const qc = useQueryClient()
  return useMutation({
    scope: { id: `habit-log-${habit.id}` },
    mutationFn: ({ date, action, today }: { date: DayKey; action: LogAction; today: DayKey }) =>
      action.kind === 'clear'
        ? habitsApi.clearLog(habit.id, date, today)
        : habitsApi.upsertLog(habit.id, date, action.input, today),
    onMutate: async ({ date, action }) => {
      const seq = ++writeSeq
      const key = `${habit.id}:${date}`
      latestWrite.set(key, seq)
      await qc.cancelQueries({ queryKey: habitKeys.days })
      const previous = cachedLog(qc, habit.id, date)
      const { inDayFeed } = applyLog(qc, habit, date, predictLog(habit, previous, date, action))
      return { seq, key, previous, inDayFeed }
    },
    onError: (err, { date }, ctx) => {
      if (ctx && latestWrite.get(ctx.key) === ctx.seq) applyLog(qc, habit, date, ctx.previous)
      else void qc.invalidateQueries({ queryKey: habitKeys.all })
      toast.error(errorMessage(err, `Couldn't save “${habit.name}”. Change undone`))
    },
    onSuccess: (result, { date }, ctx) => {
      if (ctx && latestWrite.get(ctx.key) !== ctx.seq) return
      applyLog(qc, habit, date, result.log, result)
      const justDone =
        result.outcome === 'completed' && !isSatisfied(habit, ctx?.previous ?? undefined)
      if (justDone && isMilestone(result.streak)) {
        toast.success(`${habit.icon ?? '🎉'} ${streakLabel(result.streak)}`, {
          description: `${habit.name}. Next goal: ${nextMilestone(result.streak)} ${result.streak.unit}.`
        })
      }
    },
    onSettled: (_data, _err, _vars, ctx) => {
      void qc.invalidateQueries({ queryKey: habitKeys.statsFor(habit.id) })
      void qc.invalidateQueries({ queryKey: habitKeys.allAnalytics })
      // A bonus log on an unscheduled day adds the habit to that day's feed.
      if (ctx && !ctx.inDayFeed) void qc.invalidateQueries({ queryKey: habitKeys.days })
    }
  })
}

// ── Habit CRUD ────────────────────────────────────────────────────────────────

function invalidateHabits(qc: QueryClient) {
  void qc.invalidateQueries({ queryKey: habitKeys.all })
  void qc.invalidateQueries({ queryKey: dashboardKey })
}

/** Hides a habit from every feed immediately (archive/delete) and returns an undo. */
function removeFromCaches(qc: QueryClient, habitId: string) {
  const snapshots = [
    ...qc.getQueriesData({ queryKey: habitKeys.days }),
    ...qc.getQueriesData({ queryKey: habitKeys.lists }),
    ...qc.getQueriesData({ queryKey: dashboardKey })
  ]
  qc.setQueriesData<HabitDay>({ queryKey: habitKeys.days }, (day) => {
    if (!day) return day
    const items = day.items.filter((i) => i.habit.id !== habitId)
    return { ...day, items, summary: summarizeItems(items) }
  })
  qc.setQueriesData<Habit[]>({ queryKey: habitKeys.list(false) }, (list) =>
    list?.filter((h) => h.id !== habitId)
  )
  qc.setQueriesData<DashboardData>({ queryKey: dashboardKey }, (data) =>
    data?.habits
      ? {
          ...data,
          habits: { ...data.habits, items: data.habits.items.filter((i) => i.habit.id !== habitId) }
        }
      : data
  )
  return () => {
    for (const [key, data] of snapshots) qc.setQueryData(key, data)
  }
}

export function useCreateHabit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateHabitInput) => habitsApi.create(input),
    onSuccess: (habit) => toast.success(`Added “${habit.name}”`),
    onError: (err) => toast.error(errorMessage(err, 'Could not create the habit')),
    onSettled: () => invalidateHabits(qc)
  })
}

export function useUpdateHabit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateHabitInput }) =>
      habitsApi.update(id, input),
    onSuccess: (habit) => toast.success(`Saved “${habit.name}”`),
    onError: (err) => toast.error(errorMessage(err, 'Could not save the habit')),
    onSettled: () => invalidateHabits(qc)
  })
}

export function useArchiveHabit() {
  const qc = useQueryClient()
  const unarchive = useMutation({
    mutationFn: (id: string) => habitsApi.unarchive(id),
    onSuccess: (habit) => toast.success(`Restored “${habit.name}”`),
    onError: (err) => toast.error(errorMessage(err, 'Could not restore the habit')),
    onSettled: () => invalidateHabits(qc)
  })
  const archive = useMutation({
    mutationFn: (habit: Habit) => habitsApi.archive(habit.id),
    onMutate: async (habit) => {
      await qc.cancelQueries({ queryKey: habitKeys.all })
      return { undo: removeFromCaches(qc, habit.id) }
    },
    onSuccess: (_res, habit) =>
      toast.success(`Archived “${habit.name}”`, {
        description: 'History is kept. Restore it any time from Manage habits.',
        action: { label: 'Undo', onClick: () => unarchive.mutate(habit.id) }
      }),
    onError: (err, _habit, ctx) => {
      ctx?.undo()
      toast.error(errorMessage(err, 'Could not archive the habit'))
    },
    onSettled: () => invalidateHabits(qc)
  })
  return { archive, unarchive }
}

export function useDeleteHabit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (habit: Habit) => habitsApi.remove(habit.id),
    onMutate: async (habit) => {
      await qc.cancelQueries({ queryKey: habitKeys.all })
      return { undo: removeFromCaches(qc, habit.id) }
    },
    onSuccess: (_res, habit) => toast.success(`Deleted “${habit.name}” and its history`),
    onError: (err, _habit, ctx) => {
      ctx?.undo()
      toast.error(errorMessage(err, 'Could not delete the habit'))
    },
    onSettled: () => invalidateHabits(qc)
  })
}

/** Breaks. The server works out streaks and lists again, so everything is refetched. */
export function usePauseHabits() {
  const qc = useQueryClient()
  const resume = useMutation({
    mutationFn: habitsApi.resume,
    onSuccess: () => toast.success('Welcome back'),
    onError: (err) => toast.error(errorMessage(err, 'Could not end the break')),
    onSettled: () => invalidateHabits(qc)
  })
  const pause = useMutation({
    mutationFn: ({ ids, from, to }: { ids: string[]; from: DayKey; to?: DayKey }) =>
      habitsApi.pause(ids, from, to),
    onSuccess: (_habits, { ids }) =>
      toast.success(ids.length === 1 ? 'Habit paused' : 'Enjoy your break'),
    onError: (err) => toast.error(errorMessage(err, 'Could not start the break')),
    onSettled: () => invalidateHabits(qc)
  })
  return { pause, resume }
}

export function useReorderHabits() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (ids: string[]) => habitsApi.reorder(ids),
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey: habitKeys.lists })
      const previous = qc.getQueryData<Habit[]>(habitKeys.list(false))
      if (previous) {
        const byId = new Map(previous.map((h) => [h.id, h]))
        qc.setQueryData<Habit[]>(
          habitKeys.list(false),
          ids.flatMap((id, position) => {
            const h = byId.get(id)
            return h ? [{ ...h, position }] : []
          })
        )
      }
      return { previous }
    },
    onError: (err, _ids, ctx) => {
      if (ctx?.previous) qc.setQueryData(habitKeys.list(false), ctx.previous)
      toast.error(errorMessage(err, 'Could not save the new order'))
    },
    onSettled: () => invalidateHabits(qc)
  })
}

export function useSetReminder() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: HabitReminder & { habitId?: string | null }) =>
      habitsApi.setReminder(input),
    onError: (err) => toast.error(errorMessage(err, 'Could not save the reminder')),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: habitKeys.reminders })
      void qc.invalidateQueries({ queryKey: habitKeys.lists })
    }
  })
}
