import { Injectable } from '@nestjs/common'
import {
  addDaysKey,
  completionRate,
  currentStreak,
  type DayKey,
  diffDaysKey,
  eachDayKey,
  HABIT_LOG_RANGE_MAX_DAYS,
  HABIT_TIME_OF_DAY_LABELS,
  type HabitSchedule,
  type HabitTimeOfDay,
  indexLogs,
  isDueOn,
  type LogIndex,
  longestStreak,
  minDayKey,
  outcomeOn,
  type Streak,
  startOfWeekKey,
  WEEKDAY_SHORT,
  weekdayOf
} from '@repo/core'
import { GeminiService } from '../../common/ai/gemini.service'
import { ClockService } from '../../common/clock/clock.service'
import { PrismaService } from '../../common/prisma/prisma.service'
import type { RangeQueryDto } from '../habits/dto/habit-queries.dto'
import { toLogLike, toSchedule } from '../habits/habits.mapper'

const HEATMAP_DAYS = 365
const MIN_DUE_FOR_RANKING = 3

interface Tally {
  completed: number
  due: number
}

const rateOf = (t: Tally) => (t.due > 0 ? t.completed / t.due : null)

interface LoadedHabit {
  id: string
  name: string
  icon: string | null
  color: string | null
  timeOfDay: HabitTimeOfDay
  schedule: HabitSchedule
  idx: LogIndex
}

export interface HabitAnalyticsRow {
  habitId: string
  name: string
  icon: string | null
  color: string | null
  frequencyType: HabitSchedule['frequencyType']
  completed: number
  due: number
  rate: number | null
  currentStreak: Streak
  longestStreak: Streak
}

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
    private readonly gemini: GeminiService
  ) {}

  async overview(userId: string, q: RangeQueryDto) {
    const today = await this.clock.resolveToday(userId, q.today)
    const to = q.to ? minDayKey(q.to, today) : today
    let from = q.from ?? addDaysKey(to, -29)
    if (from > to) from = to
    if (diffDaysKey(to, from) > HABIT_LOG_RANGE_MAX_DAYS)
      from = addDaysKey(to, -HABIT_LOG_RANGE_MAX_DAYS)
    const span = diffDaysKey(to, from) + 1
    const prevTo = addDaysKey(from, -1)
    const prevFrom = addDaysKey(prevTo, -(span - 1))

    const habits = await this.loadHabits(userId)

    const perHabit: HabitAnalyticsRow[] = habits.map((h) => {
      const r = completionRate(h.schedule, h.idx, from, to, today)
      return {
        habitId: h.id,
        name: h.name,
        icon: h.icon,
        color: h.color,
        frequencyType: h.schedule.frequencyType,
        completed: r.completed,
        due: r.due,
        rate: r.rate,
        currentStreak: currentStreak(h.schedule, h.idx, today),
        longestStreak: longestStreak(h.schedule, h.idx, today)
      }
    })

    const total = perHabit.reduce<Tally>(
      (t, h) => ({ completed: t.completed + h.completed, due: t.due + h.due }),
      { completed: 0, due: 0 }
    )
    const previous = habits.reduce<Tally>(
      (t, h) => {
        const r = completionRate(h.schedule, h.idx, prevFrom, prevTo, today)
        return { completed: t.completed + r.completed, due: t.due + r.due }
      },
      { completed: 0, due: 0 }
    )

    // Per-day tallies for the trend line, heatmap, weekday and time-of-day breakdowns.
    const heatmapFrom = addDaysKey(today, -(HEATMAP_DAYS - 1))
    const days = new Map<DayKey, Tally>()
    const weekdays = Array.from({ length: 7 }, () => ({ completed: 0, due: 0 }))
    const byTime = new Map<HabitTimeOfDay, Tally>()
    for (const d of eachDayKey(minDayKey(heatmapFrom, from), today)) {
      const tally: Tally = { completed: 0, due: 0 }
      const inRange = d >= from && d <= to
      for (const h of habits) {
        const outcome = outcomeOn(h.schedule, h.idx, d, today)
        let c = 0
        let due = 0
        if (h.schedule.frequencyType === 'times_per_week') {
          // No single day is "due"; count what was done so the day reads as active.
          if (outcome === 'completed') c = due = 1
        } else if (isDueOn(h.schedule, d)) {
          if (outcome === 'completed') c = due = 1
          else if (outcome === 'missed' || (outcome === 'partial' && d !== today)) due = 1
        }
        tally.completed += c
        tally.due += due
        if (inRange && due) {
          const wd = weekdays[weekdayOf(d)]!
          wd.completed += c
          wd.due += due
          const t = byTime.get(h.timeOfDay) ?? { completed: 0, due: 0 }
          t.completed += c
          t.due += due
          byTime.set(h.timeOfDay, t)
        }
      }
      days.set(d, tally)
    }

    const ranked = perHabit.filter((h) => h.due >= MIN_DUE_FOR_RANKING && h.rate !== null)
    const byRate = [...ranked].sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0))
    const weakest = byRate.at(-1)
    const streakDays = (s: Streak) => s.length * (s.unit === 'weeks' ? 7 : 1)
    const bestStreak = [...perHabit].sort(
      (a, b) => streakDays(b.currentStreak) - streakDays(a.currentStreak)
    )[0]

    return {
      today,
      from,
      to,
      summary: {
        rate: rateOf(total),
        previousRate: rateOf(previous),
        completed: total.completed,
        due: total.due,
        activeHabits: habits.length,
        bestCurrentStreak:
          bestStreak && bestStreak.currentStreak.length > 0
            ? {
                habitId: bestStreak.habitId,
                name: bestStreak.name,
                icon: bestStreak.icon,
                streak: bestStreak.currentStreak
              }
            : null,
        mostConsistent: byRate[0]
          ? {
              habitId: byRate[0].habitId,
              name: byRate[0].name,
              icon: byRate[0].icon,
              rate: byRate[0].rate
            }
          : null,
        needsAttention:
          weakest && (weakest.rate ?? 1) < 0.6 && weakest !== byRate[0]
            ? {
                habitId: weakest.habitId,
                name: weakest.name,
                icon: weakest.icon,
                rate: weakest.rate
              }
            : null
      },
      habits: perHabit,
      trend: eachDayKey(from, to).map((date) => {
        const t = days.get(date) ?? { completed: 0, due: 0 }
        return { date, ...t, rate: rateOf(t) }
      }),
      heatmap: eachDayKey(heatmapFrom, today).map((date) => {
        const t = days.get(date) ?? { completed: 0, due: 0 }
        const ratio = t.due > 0 ? t.completed / t.due : t.completed > 0 ? 1 : 0
        const level =
          t.completed === 0 ? 0 : ratio < 0.34 ? 1 : ratio < 0.67 ? 2 : ratio < 1 ? 3 : 4
        return { date, ...t, level }
      }),
      weekdays: weekdays.map((t, weekday) => ({ weekday, ...t, rate: rateOf(t) })),
      timeOfDay: (Object.keys(HABIT_TIME_OF_DAY_LABELS) as HabitTimeOfDay[])
        .map((timeOfDay) => {
          const t = byTime.get(timeOfDay) ?? { completed: 0, due: 0 }
          return { timeOfDay, ...t, rate: rateOf(t) }
        })
        .filter((t) => t.due > 0)
    }
  }

  /**
   * A short read of last week (Mon–Sun), generated once and cached per week. Without Gemini it
   * falls back to a plain summary built from the same numbers.
   */
  async weeklyInsight(userId: string, clientToday?: string) {
    const today = await this.clock.resolveToday(userId, clientToday)
    const weekStart = addDaysKey(startOfWeekKey(today), -7)
    const weekEnd = addDaysKey(weekStart, 6)

    const cached = await this.prisma.habitInsight.findUnique({
      where: { userId_weekStart: { userId, weekStart } }
    })
    if (cached) return { weekStart, weekEnd, text: cached.text, source: 'cache' as const }

    const habits = await this.loadHabits(userId)
    const rows = habits
      .map((h) => {
        const r = completionRate(h.schedule, h.idx, weekStart, weekEnd, today)
        const missedDays = eachDayKey(weekStart, weekEnd)
          .filter((d) => outcomeOn(h.schedule, h.idx, d, today) === 'missed')
          .map((d) => WEEKDAY_SHORT[weekdayOf(d)])
        return { name: h.name, ...r, missedDays, streak: currentStreak(h.schedule, h.idx, today) }
      })
      .filter((r) => r.due > 0)

    if (rows.length === 0) {
      return {
        weekStart,
        weekEnd,
        text: 'No habits were scheduled last week — once you have a week of check-ins, a summary will appear here.',
        source: 'empty' as const
      }
    }

    const completed = rows.reduce((s, r) => s + r.completed, 0)
    const due = rows.reduce((s, r) => s + r.due, 0)
    const lines = rows.map(
      (r) =>
        `- ${r.name}: ${r.completed}/${r.due} (${Math.round((r.rate ?? 0) * 100)}%), current streak ${r.streak.length} ${r.streak.unit}${r.missedDays.length ? `, missed on ${r.missedDays.join(', ')}` : ''}`
    )
    const prompt = `You are a supportive habit coach. Here is a user's habit data for the week ${weekStart} to ${weekEnd}.
Overall: ${completed}/${due} scheduled check-ins completed.
${lines.join('\n')}

Write 2-3 short sentences (max 70 words) of plain text: name one specific win, one specific pattern worth
attention (e.g. a weekday that keeps slipping), and one concrete suggestion for next week.
No markdown, no bullet points, no greeting.`

    const generated = await this.gemini.generateText(prompt)
    const text = generated ?? this.fallbackInsight(rows, completed, due)
    await this.prisma.habitInsight.upsert({
      where: { userId_weekStart: { userId, weekStart } },
      create: { userId, weekStart, text },
      update: { text }
    })
    return { weekStart, weekEnd, text, source: generated ? ('ai' as const) : ('summary' as const) }
  }

  private fallbackInsight(
    rows: { name: string; rate: number | null; due: number }[],
    completed: number,
    due: number
  ): string {
    const sorted = [...rows].sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0))
    const best = sorted[0]
    const worst = sorted.at(-1)
    const pct = (r: number | null) => `${Math.round((r ?? 0) * 100)}%`
    let text = `Last week you completed ${completed} of ${due} scheduled check-ins (${pct(completed / due)}).`
    if (best) text += ` Strongest: ${best.name} at ${pct(best.rate)}.`
    if (worst && worst !== best && (worst.rate ?? 1) < 0.7) {
      text += ` ${worst.name} slipped to ${pct(worst.rate)} — consider a smaller target or a reminder.`
    }
    return text
  }

  private async loadHabits(userId: string): Promise<LoadedHabit[]> {
    const habits = await this.prisma.habit.findMany({
      where: { userId, archivedAt: null },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }]
    })
    const logs = await this.prisma.habitLog.findMany({
      where: { userId, habitId: { in: habits.map((h) => h.id) } },
      select: { habitId: true, date: true, status: true, value: true }
    })
    const byHabit = new Map<string, typeof logs>()
    for (const l of logs) {
      const list = byHabit.get(l.habitId)
      if (list) list.push(l)
      else byHabit.set(l.habitId, [l])
    }
    return habits.map((h) => ({
      id: h.id,
      name: h.name,
      icon: h.icon,
      color: h.color,
      timeOfDay: h.timeOfDay,
      schedule: toSchedule(h),
      idx: indexLogs((byHabit.get(h.id) ?? []).map(toLogLike))
    }))
  }
}
