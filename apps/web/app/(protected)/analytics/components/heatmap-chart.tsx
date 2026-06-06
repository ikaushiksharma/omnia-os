export default function HeatmapChart({ data }: { data: { date: string; count: number }[] }) {
  // Simple CSS grid implementation for GitHub style heatmap

  const days = Array.from({ length: 365 }).map((_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (364 - i))
    const dateStr = d.toISOString().split('T')[0]
    const match = data?.find((item) => item.date === dateStr)
    return {
      dateStr,
      count: match ? match.count : 0
    }
  })

  const getIntensity = (count: number) => {
    if (count === 0) return 'bg-slate-100 dark:bg-zinc-800'
    if (count === 1) return 'bg-blue-200 dark:bg-blue-900/40'
    if (count === 2) return 'bg-blue-400 dark:bg-blue-700/60'
    if (count === 3) return 'bg-blue-500 dark:bg-blue-600'
    return 'bg-blue-600 dark:bg-blue-500'
  }

  return (
    <div className="w-full overflow-x-auto pb-2">
      <div
        className="flex flex-col gap-1.5 min-w-max"
        style={{ height: '140px', flexWrap: 'wrap' }}
      >
        {days.map((day, i) => (
          <div
            key={i}
            className={`w-3.5 h-3.5 rounded-sm ${getIntensity(day.count)} transition-colors hover:ring-2 ring-slate-400`}
            title={`${day.dateStr}: ${day.count} completions`}
          />
        ))}
      </div>
      <div className="flex justify-end items-center mt-4 text-xs text-slate-500 space-x-2">
        <span>Less</span>
        <div className="flex space-x-1.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className={`w-3 h-3 rounded-sm ${getIntensity(i)}`} />
          ))}
        </div>
        <span>More</span>
      </div>
    </div>
  )
}
