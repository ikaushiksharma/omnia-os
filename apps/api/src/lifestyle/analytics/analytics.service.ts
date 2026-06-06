import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { startOfYear, endOfYear, startOfWeek, endOfWeek, subDays, format } from 'date-fns'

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
}
