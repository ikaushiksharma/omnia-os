'use client'
import { analyticsApi } from '@repo/api-client'
import { ArrowLeft, BarChart3, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import HeatmapChart from './components/heatmap-chart'
import SummaryCards from './components/summary-cards'
import TrendsChart from './components/trends-chart'

export default function AnalyticsPage() {
  const [heatmapData, setHeatmapData] = useState<{ date: string; count: number }[]>([])
  const [trendsData, setTrendsData] = useState<
    { habitName: string; date: string; value: number }[]
  >([])
  const [summaryData, setSummaryData] = useState<{
    totalCompletions: number
    mostConsistentHabit: string | null
    mostSkippedHabit: string | null
  }>({
    totalCompletions: 0,
    mostConsistentHabit: null,
    mostSkippedHabit: null
  })
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function loadData() {
      setIsLoading(true)
      try {
        const [heatmap, trends, summary] = await Promise.all([
          analyticsApi.getHeatmap(),
          analyticsApi.getTrends(),
          analyticsApi.getSummary()
        ])
        setHeatmapData(heatmap)
        setTrendsData(trends)
        setSummaryData(summary)
      } catch (err) {
        console.error('Failed to load analytics data', err)
      } finally {
        setIsLoading(false)
      }
    }
    loadData()
  }, [])

  return (
    <div className="mx-auto max-w-7xl px-2 py-6 sm:px-4 md:px-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/lifestyle/habit-tracker/dashboard"
          className="p-2 rounded-xl glass-tier-2 border border-border text-muted-foreground hover:text-foreground hover:border-primary/40 transition-all"
        >
          <ArrowLeft size={16} />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <BarChart3 size={20} className="text-primary" />
            Habit Analytics
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">Your consistency at a glance</p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 size={24} className="text-muted-foreground animate-spin" />
        </div>
      ) : (
        <div className="space-y-5">
          {/* Summary Cards */}
          <SummaryCards summary={summaryData} />

          {/* Charts Row */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            {/* Heatmap */}
            <div className="glass-tier-2 border border-border rounded-xl p-5">
              <h2 className="text-sm font-semibold text-foreground mb-1">Yearly Consistency</h2>
              <p className="text-xs text-muted-foreground mb-4">
                Your habit completion over the past year
              </p>
              <HeatmapChart data={heatmapData} />
            </div>

            {/* Trends */}
            <div className="glass-tier-2 border border-border rounded-xl p-5">
              <h2 className="text-sm font-semibold text-foreground mb-1">Trends</h2>
              <p className="text-xs text-muted-foreground mb-4">
                Completion rates over the last 30 days
              </p>
              <TrendsChart data={trendsData} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
