import { Injectable } from '@nestjs/common'
import {
  differenceInCalendarDays,
  endOfWeek,
  endOfYear,
  format,
  parseISO,
  startOfWeek,
  startOfYear,
  subDays
} from 'date-fns'
import { PrismaService } from '../../common/prisma/prisma.service'

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getHeatmapData(userId: string, year: number) {
    // Basic implementation: fetch all logs for the year and count completions per day
    const startDate = startOfYear(new Date(year, 0, 1))
    const endDate = endOfYear(new Date(year, 0, 1))

    const logs = await this.prisma.habitLog.findMany({
      where: {
        userId,
        date: {
          gte: format(startDate, 'yyyy-MM-dd'),
          lte: format(endDate, 'yyyy-MM-dd')
        },
        status: 'completed'
      }
    })

    const heatmap: Record<string, number> = {}
    for (const log of logs) {
      if (!heatmap[log.date]) {
        heatmap[log.date] = 0
      }
      heatmap[log.date]++
    }

    return Object.keys(heatmap).map((date) => ({
      date,
      count: heatmap[date]
    }))
  }

  async getTrendsData(userId: string) {
    // Simplified: return completions grouped by habit and date for the last 30 days
    const thirtyDaysAgo = format(subDays(new Date(), 30), 'yyyy-MM-dd')

    const logs = await this.prisma.habitLog.findMany({
      where: {
        userId,
        date: { gte: thirtyDaysAgo },
        status: 'completed' // only consider completions for basic trend
      },
      include: {
        habit: {
          select: { name: true }
        }
      }
    })

    return logs.map((l) => ({
      habitName: l.habit.name,
      date: l.date,
      value: l.value || 1
    }))
  }

  async getWeeklySummary(userId: string) {
    const today = new Date()
    const startWeek = format(startOfWeek(today, { weekStartsOn: 1 }), 'yyyy-MM-dd')
    const endWeek = format(endOfWeek(today, { weekStartsOn: 1 }), 'yyyy-MM-dd')

    const logs = await this.prisma.habitLog.findMany({
      where: {
        userId,
        date: { gte: startWeek, lte: endWeek }
      },
      include: { habit: true }
    })

    const completions = logs.filter((l) => l.status === 'completed')
    const skips = logs.filter((l) => l.status === 'skipped' || l.status === 'failed')

    const completedCounts: Record<string, number> = {}
    const skipCounts: Record<string, number> = {}

    for (const log of completions) {
      completedCounts[log.habit.name] = (completedCounts[log.habit.name] || 0) + 1
    }
    for (const log of skips) {
      skipCounts[log.habit.name] = (skipCounts[log.habit.name] || 0) + 1
    }

    const mostConsistent =
      Object.keys(completedCounts).sort((a, b) => completedCounts[b] - completedCounts[a])[0] ||
      null
    const mostSkipped =
      Object.keys(skipCounts).sort((a, b) => skipCounts[b] - skipCounts[a])[0] || null

    return {
      totalCompletions: completions.length,
      mostConsistentHabit: mostConsistent,
      mostSkippedHabit: mostSkipped
    }
  }

  async getStreaks(userId: string) {
    const habits = await this.prisma.habit.findMany({
      where: { userId },
      select: { id: true, name: true }
    })

    const results = await Promise.all(
      habits.map(async (habit) => {
        const logs = await this.prisma.habitLog.findMany({
          where: { habitId: habit.id, userId, status: 'completed' },
          orderBy: { date: 'asc' },
          select: { date: true }
        })

        const dates = logs.map((l) => l.date).sort()

        let currentStreak = 0
        let longestStreak = 0
        let tempStreak = 0
        const today = format(new Date(), 'yyyy-MM-dd')
        const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd')

        for (let i = 0; i < dates.length; i++) {
          if (i === 0) {
            tempStreak = 1
          } else {
            const prev = parseISO(dates[i - 1])
            const curr = parseISO(dates[i])
            const diff = differenceInCalendarDays(curr, prev)
            if (diff === 1) {
              tempStreak++
            } else if (diff > 1) {
              tempStreak = 1
            }
          }
          if (tempStreak > longestStreak) longestStreak = tempStreak
        }

        if (dates.length > 0) {
          const last = dates[dates.length - 1]
          if (last === today || last === yesterday) {
            currentStreak = 1
            for (let i = dates.length - 2; i >= 0; i--) {
              const diff = differenceInCalendarDays(parseISO(dates[i + 1]), parseISO(dates[i]))
              if (diff === 1) {
                currentStreak++
              } else {
                break
              }
            }
          }
        }

        const milestones = [7, 30, 100].filter((m) => longestStreak >= m)

        return {
          habitId: habit.id,
          habitName: habit.name,
          currentStreak,
          longestStreak,
          milestones
        }
      })
    )

    return results
  }
}
