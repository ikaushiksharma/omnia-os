'use client'
import { useEffect, useState } from 'react'
import { analyticsApi } from '@repo/api-client'
import HeatmapChart from './components/heatmap-chart'
import TrendsChart from './components/trends-chart'
import SummaryCards from './components/summary-cards'

export default function AnalyticsPage() {
  const [heatmapData, setHeatmapData] = useState([])
  const [trendsData, setTrendsData] = useState([])
  const [summaryData, setSummaryData] = useState({
    totalCompletions: 0,
    mostConsistentHabit: null,
    mostSkippedHabit: null
  })

  useEffect(() => {
    async function loadData() {
      try {
        const heatmap = await analyticsApi.getHeatmap()
        setHeatmapData(heatmap as any)

        const trends = await analyticsApi.getTrends()
        setTrendsData(trends as any)

        const summary = await analyticsApi.getSummary()
        setSummaryData(summary as any)
      } catch (err) {
        console.error('Failed to load analytics data', err)
      }
    }
    loadData()
  }, [])

  return (
    <div className="container mx-auto p-4 md:p-8 space-y-8 animate-in fade-in">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
        Habit Analytics
      </h1>
      <p className="text-slate-500">Track your consistency and correlations over time.</p>

      <SummaryCards summary={summaryData} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="p-6 bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-slate-100 dark:border-zinc-800">
          <h2 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
            Yearly Consistency
          </h2>
          <HeatmapChart data={heatmapData} />
        </div>

        <div className="p-6 bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-slate-100 dark:border-zinc-800">
          <h2 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
            Habit Trends (Last 30 Days)
          </h2>
          <TrendsChart data={trendsData} />
        </div>
      </div>
    </div>
  )
}
