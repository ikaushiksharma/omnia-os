import { Injectable } from '@nestjs/common'
import {
  addDays,
  differenceInCalendarDays,
  endOfDay,
  format,
  getDay,
  startOfDay,
  startOfWeek,
  subDays
} from 'date-fns'
import { PrismaService } from '../common/prisma/prisma.service'

/** Number of days rendered by the activity heatmap. 26 weeks reads well at ~13px cells. */
const HEATMAP_DAYS = 182
/** Default window for the trend chart. */
const DEFAULT_RANGE_DAYS = 30
/** A "pomodoro" is any work session at least this long. */
const POMODORO_SECONDS = 25 * 60

type DayKey = string

interface DayBucket {
  date: DayKey
  tasksCompleted: number
  tasksCreated: number
  focusMinutes: number
  habitsCompleted: number
  notesTouched: number
}

function emptyBucket(date: DayKey): DayBucket {
  return {
    date,
    tasksCompleted: 0,
    tasksCreated: 0,
    focusMinutes: 0,
    habitsCompleted: 0,
    notesTouched: 0
  }
}

function pct(part: number, whole: number) {
  return whole > 0 ? Math.round((part / whole) * 100) : 0
}

function delta(current: number, previous: number) {
  if (previous === 0) return current === 0 ? 0 : 100
  return Math.round(((current - previous) / previous) * 100)
}

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Public API ──────────────────────────────────────────────────────────────

  async getDashboardData(userId: string, rangeDays = DEFAULT_RANGE_DAYS) {
    const now = new Date()
    const days = this.clampRange(rangeDays)

    // The widest window any section needs: heatmap, or two range-lengths for deltas.
    const lookbackDays = Math.max(HEATMAP_DAYS, days * 2)
    const lookbackStart = startOfDay(subDays(now, lookbackDays - 1))
    const todayStart = startOfDay(now)
    const todayEnd = endOfDay(now)
    const todayKey = format(now, 'yyyy-MM-dd')

    const [
      tasks,
      projects,
      notesCount,
      recentNotes,
      notesInWindow,
      habits,
      habitLogs,
      focusSessions,
      todayEvents,
      watchlistGroups,
      unreadEmails,
      urgentEmails,
      recentUnreadEmails
    ] = await Promise.all([
      this.prisma.task.findMany({
        where: { userId },
        select: {
          id: true,
          title: true,
          priority: true,
          dueDate: true,
          myDayDate: true,
          completedAt: true,
          createdAt: true,
          isUrgent: true,
          isImportant: true,
          projectId: true,
          project: { select: { id: true, name: true, color: true } }
        }
      }),
      this.prisma.project.findMany({
        where: { userId },
        include: { _count: { select: { tasks: true } } },
        orderBy: { updatedAt: 'desc' }
      }),
      this.prisma.note.count({ where: { userId } }),
      this.prisma.note.findMany({
        where: { userId },
        orderBy: { updatedAt: 'desc' },
        take: 5,
        select: { id: true, title: true, tags: true, updatedAt: true }
      }),
      this.prisma.note.findMany({
        where: { userId, updatedAt: { gte: lookbackStart } },
        select: { updatedAt: true }
      }),
      this.prisma.habit.findMany({
        where: { userId },
        select: {
          id: true,
          name: true,
          type: true,
          targetValue: true,
          frequencyType: true,
          frequencyValues: true,
          timeOfDay: true
        }
      }),
      this.prisma.habitLog.findMany({
        where: { userId, date: { gte: format(lookbackStart, 'yyyy-MM-dd') } },
        select: { habitId: true, date: true, status: true, value: true }
      }),
      this.prisma.focusSession.findMany({
        where: { userId, startedAt: { gte: lookbackStart }, sessionType: 'work' },
        select: { startedAt: true, durationSeconds: true }
      }),
      this.prisma.calendarEvent.findMany({
        where: { userId, startTime: { gte: todayStart, lte: todayEnd } },
        orderBy: { startTime: 'asc' },
        select: {
          id: true,
          title: true,
          startTime: true,
          endTime: true,
          allDay: true,
          color: true
        }
      }),
      this.prisma.watchlistItem.groupBy({
        by: ['status'],
        where: { userId },
        _count: { _all: true }
      }),
      this.prisma.emailCache.count({ where: { userId, isRead: false } }),
      this.prisma.emailCache.count({ where: { userId, isRead: false, urgency: 'urgent' } }),
      // Ordering by `urgency` in SQL would sort alphabetically, which buries
      // "urgent" under "normal" — take the newest unread and rank in memory.
      this.prisma.emailCache.findMany({
        where: { userId, isRead: false },
        orderBy: { date: 'desc' },
        take: 12,
        select: { id: true, subject: true, fromName: true, fromEmail: true, urgency: true }
      })
    ])

    // ── Day buckets ───────────────────────────────────────────────────────────
    const buckets = this.buildBuckets(lookbackStart, now, {
      tasks,
      notes: notesInWindow,
      habitLogs,
      focusSessions
    })

    // ── Tasks ─────────────────────────────────────────────────────────────────
    const completedTasks = tasks.filter((t) => t.completedAt !== null)
    const openTasks = tasks.filter((t) => t.completedAt === null)
    const overdueTasks = openTasks.filter((t) => t.dueDate && t.dueDate < todayStart)
    const dueTodayTasks = openTasks.filter(
      (t) => t.dueDate && t.dueDate >= todayStart && t.dueDate <= todayEnd
    )
    const completedToday = completedTasks.filter(
      (t) => t.completedAt && t.completedAt >= todayStart
    ).length

    const priorityBreakdown = (['urgent', 'high', 'medium', 'low'] as const).map((p) => ({
      priority: p,
      count: openTasks.filter((t) => t.priority === p).length
    }))

    const eisenhower = {
      do: openTasks.filter((t) => t.isUrgent && t.isImportant).length,
      schedule: openTasks.filter((t) => !t.isUrgent && t.isImportant).length,
      delegate: openTasks.filter((t) => t.isUrgent && !t.isImportant).length,
      eliminate: openTasks.filter((t) => !t.isUrgent && !t.isImportant).length
    }

    // ── Agenda: today's calendar events + tasks committed to or due today ──────
    const agenda = this.buildAgenda(todayEvents, openTasks, todayStart, todayEnd)

    // ── Habits ────────────────────────────────────────────────────────────────
    const habitsToday = this.buildHabitsToday(habits, habitLogs, now, todayKey)
    const habitsDone = habitsToday.filter((h) => h.status === 'completed').length

    // ── Focus ─────────────────────────────────────────────────────────────────
    const todaySessions = focusSessions.filter((s) => s.startedAt >= todayStart)
    const weekStart = startOfWeek(now, { weekStartsOn: 1 })
    const weekSessions = focusSessions.filter((s) => s.startedAt >= weekStart)
    const focusSeconds = (list: typeof focusSessions) =>
      list.reduce((sum, s) => sum + (s.durationSeconds ?? 0), 0)

    const focus = {
      todayMinutes: Math.round(focusSeconds(todaySessions) / 60),
      todaySessions: todaySessions.length,
      todayPomodoros: todaySessions.filter((s) => (s.durationSeconds ?? 0) >= POMODORO_SECONDS)
        .length,
      weekMinutes: Math.round(focusSeconds(weekSessions) / 60),
      dailyGoalMinutes: 120,
      last7Days: buckets.slice(-7).map((b) => ({ date: b.date, minutes: b.focusMinutes }))
    }

    // ── Projects ──────────────────────────────────────────────────────────────
    const tasksByProject = new Map<string, { total: number; completed: number }>()
    for (const t of tasks) {
      const entry = tasksByProject.get(t.projectId) ?? { total: 0, completed: 0 }
      entry.total += 1
      if (t.completedAt) entry.completed += 1
      tasksByProject.set(t.projectId, entry)
    }

    const projectSummaries = projects
      .map((p) => {
        const counts = tasksByProject.get(p.id) ?? { total: 0, completed: 0 }
        return {
          id: p.id,
          name: p.name,
          color: p.color,
          tasksCount: p._count.tasks,
          completedCount: counts.completed,
          openCount: counts.total - counts.completed,
          progress: pct(counts.completed, counts.total)
        }
      })
      .sort((a, b) => b.openCount - a.openCount)

    // ── Watchlist ─────────────────────────────────────────────────────────────
    const watchlistCounts = Object.fromEntries(
      watchlistGroups.map((g) => [g.status, g._count._all])
    ) as Record<string, number>
    const watchlist = {
      total: Object.values(watchlistCounts).reduce((a, b) => a + b, 0),
      wantToWatch: watchlistCounts.WANT_TO_WATCH ?? 0,
      watched: watchlistCounts.WATCHED ?? 0
    }

    // ── Series, trends, heatmap, streak ────────────────────────────────────────
    const series = buckets.slice(-days)
    const trends = this.buildTrends(buckets, days)
    const heatmap = this.buildHeatmap(buckets.slice(-HEATMAP_DAYS))
    const streak = this.buildStreak(buckets, todayKey)

    return {
      range: { days, from: series[0]?.date ?? todayKey, to: todayKey },

      // Kept for backwards compatibility with the previous payload shape.
      stats: {
        notesCount,
        openTasksCount: openTasks.length,
        completedTasksCount: completedTasks.length,
        projectsCount: projects.length,
        totalProjectTasks: projects.reduce((s, p) => s + p._count.tasks, 0),
        watchlistCount: watchlist.total,
        habitsCount: habits.length,
        unreadEmailsCount: unreadEmails
      },

      tasks: {
        total: tasks.length,
        open: openTasks.length,
        completed: completedTasks.length,
        urgent: openTasks.filter((t) => t.isUrgent).length,
        overdue: overdueTasks.length,
        dueToday: dueTodayTasks.length,
        completedToday,
        completionRate: pct(completedTasks.length, tasks.length),
        priorityBreakdown,
        eisenhower
      },

      projects: projectSummaries,
      agenda,
      habits: {
        total: habits.length,
        dueToday: habitsToday.length,
        completedToday: habitsDone,
        completionRate: pct(habitsDone, habitsToday.length),
        items: habitsToday
      },
      focus,
      notes: {
        total: notesCount,
        recent: recentNotes.map((n) => ({
          id: n.id,
          title: n.title,
          tags: n.tags,
          updatedAt: n.updatedAt.toISOString()
        }))
      },
      watchlist,
      emails: {
        unread: unreadEmails,
        urgent: urgentEmails,
        recent: [...recentUnreadEmails]
          .sort((a, b) => Number(b.urgency === 'urgent') - Number(a.urgency === 'urgent'))
          .slice(0, 4)
          .map((e) => ({
            id: e.id,
            subject: e.subject,
            from: e.fromName || e.fromEmail,
            urgency: e.urgency
          }))
      },
      series,
      trends,
      heatmap,
      streak
    }
  }

  /** Range-only slice, so the trend chart can switch windows without refetching everything. */
  async getActivity(userId: string, rangeDays = DEFAULT_RANGE_DAYS) {
    const now = new Date()
    const days = this.clampRange(rangeDays)
    const lookbackStart = startOfDay(subDays(now, days * 2 - 1))

    const [tasks, notes, habitLogs, focusSessions] = await Promise.all([
      this.prisma.task.findMany({
        where: {
          userId,
          OR: [{ completedAt: { gte: lookbackStart } }, { createdAt: { gte: lookbackStart } }]
        },
        select: { completedAt: true, createdAt: true }
      }),
      this.prisma.note.findMany({
        where: { userId, updatedAt: { gte: lookbackStart } },
        select: { updatedAt: true }
      }),
      this.prisma.habitLog.findMany({
        where: { userId, date: { gte: format(lookbackStart, 'yyyy-MM-dd') } },
        select: { date: true, status: true }
      }),
      this.prisma.focusSession.findMany({
        where: { userId, startedAt: { gte: lookbackStart }, sessionType: 'work' },
        select: { startedAt: true, durationSeconds: true }
      })
    ])

    const buckets = this.buildBuckets(lookbackStart, now, {
      tasks,
      notes,
      habitLogs,
      focusSessions
    })

    return {
      range: {
        days,
        from: format(subDays(now, days - 1), 'yyyy-MM-dd'),
        to: format(now, 'yyyy-MM-dd')
      },
      series: buckets.slice(-days),
      trends: this.buildTrends(buckets, days)
    }
  }

  // ── Internals ───────────────────────────────────────────────────────────────

  private clampRange(days: number) {
    if (!Number.isFinite(days)) return DEFAULT_RANGE_DAYS
    return Math.min(Math.max(Math.trunc(days), 7), 90)
  }

  private buildBuckets(
    start: Date,
    end: Date,
    data: {
      tasks: { completedAt?: Date | null; createdAt: Date }[]
      notes: { updatedAt: Date }[]
      habitLogs: { date: string; status: string }[]
      focusSessions: { startedAt: Date; durationSeconds?: number | null }[]
    }
  ): DayBucket[] {
    const total = differenceInCalendarDays(startOfDay(end), startOfDay(start)) + 1
    const map = new Map<DayKey, DayBucket>()
    for (let i = 0; i < total; i++) {
      const key = format(addDays(startOfDay(start), i), 'yyyy-MM-dd')
      map.set(key, emptyBucket(key))
    }

    const bump = (key: DayKey, apply: (b: DayBucket) => void) => {
      const bucket = map.get(key)
      if (bucket) apply(bucket)
    }

    for (const t of data.tasks) {
      if (t.completedAt) bump(format(t.completedAt, 'yyyy-MM-dd'), (b) => b.tasksCompleted++)
      bump(format(t.createdAt, 'yyyy-MM-dd'), (b) => b.tasksCreated++)
    }
    for (const n of data.notes) {
      bump(format(n.updatedAt, 'yyyy-MM-dd'), (b) => b.notesTouched++)
    }
    for (const l of data.habitLogs) {
      if (l.status === 'completed') bump(l.date, (b) => b.habitsCompleted++)
    }
    for (const s of data.focusSessions) {
      const minutes = Math.round((s.durationSeconds ?? 0) / 60)
      if (minutes > 0) bump(format(s.startedAt, 'yyyy-MM-dd'), (b) => (b.focusMinutes += minutes))
    }

    return [...map.values()]
  }

  private buildTrends(buckets: DayBucket[], days: number) {
    const current = buckets.slice(-days)
    const previous = buckets.slice(-days * 2, -days)

    const sum = (list: DayBucket[], key: keyof Omit<DayBucket, 'date'>) =>
      list.reduce((acc, b) => acc + b[key], 0)

    const metric = (key: keyof Omit<DayBucket, 'date'>) => {
      const currentTotal = sum(current, key)
      const previousTotal = sum(previous, key)
      return {
        current: currentTotal,
        previous: previousTotal,
        deltaPercent: delta(currentTotal, previousTotal)
      }
    }

    return {
      tasksCompleted: metric('tasksCompleted'),
      focusMinutes: metric('focusMinutes'),
      habitsCompleted: metric('habitsCompleted'),
      notesTouched: metric('notesTouched')
    }
  }

  /** Combined activity per day, bucketed into 5 ordinal levels for the heatmap ramp. */
  private buildHeatmap(buckets: DayBucket[]) {
    const scored = buckets.map((b) => ({
      date: b.date,
      count:
        b.tasksCompleted + b.habitsCompleted + b.notesTouched + Math.round(b.focusMinutes / 25),
      breakdown: {
        tasks: b.tasksCompleted,
        habits: b.habitsCompleted,
        notes: b.notesTouched,
        focusMinutes: b.focusMinutes
      }
    }))

    const max = Math.max(...scored.map((d) => d.count), 0)
    return scored.map((d) => ({
      ...d,
      level: d.count === 0 || max === 0 ? 0 : Math.min(4, Math.ceil((d.count / max) * 4))
    }))
  }

  /** Consecutive days with any activity, ending today (or yesterday — today may still be young). */
  private buildStreak(buckets: DayBucket[], todayKey: DayKey) {
    const active = (b: DayBucket) =>
      b.tasksCompleted + b.habitsCompleted + b.notesTouched + b.focusMinutes > 0

    let current = 0
    for (let i = buckets.length - 1; i >= 0; i--) {
      const bucket = buckets[i]
      if (!bucket) break
      if (active(bucket)) {
        current++
      } else if (bucket.date !== todayKey) {
        break
      }
    }

    let best = 0
    let run = 0
    for (const b of buckets) {
      run = active(b) ? run + 1 : 0
      best = Math.max(best, run)
    }

    return { current, best: Math.max(best, current) }
  }

  private buildAgenda(
    events: {
      id: string
      title: string
      startTime: Date
      endTime: Date
      allDay: boolean
      color: string | null
    }[],
    openTasks: {
      id: string
      title: string
      priority: string
      dueDate: Date | null
      myDayDate: Date | null
      projectId: string
      project: { id: string; name: string; color: string } | null
    }[],
    todayStart: Date,
    todayEnd: Date
  ) {
    const eventEntries = events.map((e) => ({
      kind: 'event' as const,
      id: e.id,
      title: e.title,
      startTime: e.startTime.toISOString(),
      endTime: e.endTime.toISOString(),
      allDay: e.allDay,
      color: e.color,
      priority: null as string | null,
      projectId: null as string | null,
      projectName: null as string | null
    }))

    const taskEntries = openTasks
      .filter((t) => {
        const dueToday = t.dueDate && t.dueDate >= todayStart && t.dueDate <= todayEnd
        const myDay = t.myDayDate && t.myDayDate >= todayStart && t.myDayDate <= todayEnd
        return Boolean(dueToday || myDay)
      })
      .map((t) => ({
        kind: 'task' as const,
        id: t.id,
        title: t.title,
        startTime: (t.dueDate ?? t.myDayDate ?? todayStart).toISOString(),
        endTime: null,
        allDay: !t.dueDate,
        color: t.project?.color ?? null,
        priority: t.priority,
        projectId: t.projectId,
        projectName: t.project?.name ?? null
      }))

    return [...eventEntries, ...taskEntries]
      .sort((a, b) => {
        if (a.allDay !== b.allDay) return a.allDay ? -1 : 1
        return a.startTime.localeCompare(b.startTime)
      })
      .slice(0, 12)
  }

  private buildHabitsToday(
    habits: {
      id: string
      name: string
      type: string
      targetValue: number | null
      frequencyType: string
      frequencyValues: unknown
      timeOfDay: string
    }[],
    logs: { habitId: string; date: string; status: string; value: number | null }[],
    now: Date,
    todayKey: DayKey
  ) {
    const weekday = getDay(now)
    const weekStartKey = format(startOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd')

    const logsByHabit = new Map<string, typeof logs>()
    for (const log of logs) {
      const list = logsByHabit.get(log.habitId) ?? []
      list.push(log)
      logsByHabit.set(log.habitId, list)
    }

    return habits
      .filter((h) => {
        if (h.frequencyType === 'specific_days') {
          const days = Array.isArray(h.frequencyValues) ? (h.frequencyValues as number[]) : []
          return days.includes(weekday)
        }
        return true
      })
      .map((h) => {
        const habitLogs = logsByHabit.get(h.id) ?? []
        const todayLog = habitLogs.find((l) => l.date === todayKey)
        const doneThisWeek = habitLogs.filter(
          (l) => l.date >= weekStartKey && l.status === 'completed'
        ).length

        return {
          id: h.id,
          name: h.name,
          type: h.type,
          targetValue: h.targetValue,
          timeOfDay: h.timeOfDay,
          frequencyType: h.frequencyType,
          weeklyTarget:
            h.frequencyType === 'times_per_week' && typeof h.frequencyValues === 'number'
              ? h.frequencyValues
              : null,
          doneThisWeek,
          status: todayLog?.status ?? null,
          value: todayLog?.value ?? null,
          streak: this.habitStreak(habitLogs, now)
        }
      })
      .sort((a, b) => {
        const done = Number(a.status === 'completed') - Number(b.status === 'completed')
        if (done !== 0) return done
        return a.name.localeCompare(b.name)
      })
  }

  /** Consecutive completed days ending today (an unlogged today does not break the streak). */
  private habitStreak(logs: { date: string; status: string }[], now: Date) {
    const completed = new Set(logs.filter((l) => l.status === 'completed').map((l) => l.date))
    const skipped = new Set(logs.filter((l) => l.status === 'skipped').map((l) => l.date))

    let streak = 0
    for (let i = 0; i < HEATMAP_DAYS; i++) {
      const key = format(subDays(now, i), 'yyyy-MM-dd')
      if (completed.has(key)) {
        streak++
      } else if (skipped.has(key)) {
        // A deliberate skip pauses the streak rather than ending it.
      } else if (i > 0) {
        break
      }
    }
    return streak
  }
}
