export default function HeatmapChart({ data }: { data: { date: string; count: number }[] }) {
  const days = Array.from({ length: 365 }).map((_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (364 - i))
    const dateStr = d.toISOString().substring(0, 10)
    const match = data?.find((item) => item.date === dateStr)
    return { dateStr, count: match ? match.count : 0 }
  })

  const getIntensity = (count: number) => {
    if (count === 0) return 'bg-muted/80'
    if (count === 1) return 'bg-primary/30'
    if (count === 2) return 'bg-primary/55'
    if (count === 3) return 'bg-primary/80'
    return 'bg-primary'
  }

  // Group into weeks for proper heatmap display
  const weeks: { dateStr: string; count: number }[][] = []
  let currentWeek: { dateStr: string; count: number }[] = []

  // Determine the day of week for the first day
  const firstDate = new Date()
  firstDate.setDate(firstDate.getDate() - 364)
  const firstDayOfWeek = firstDate.getDay() // 0 = Sunday

  // Add leading empty slots
  for (let i = 0; i < firstDayOfWeek; i++) {
    currentWeek.push({ dateStr: '', count: -1 })
  }

  for (const day of days) {
    currentWeek.push(day)
    if (currentWeek.length === 7) {
      weeks.push(currentWeek)
      currentWeek = []
    }
  }
  if (currentWeek.length > 0) {
    while (currentWeek.length < 7) currentWeek.push({ dateStr: '', count: -1 })
    weeks.push(currentWeek)
  }

  return (
    <div className="w-full overflow-x-auto">
      <div className="flex gap-1 min-w-max">
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-1">
            {week.map((day, di) => (
              <div
                key={di}
                className={`w-3 h-3 rounded-sm transition-colors ${
                  day.count === -1 ? 'opacity-0' : getIntensity(day.count)
                }`}
                title={day.dateStr ? `${day.dateStr}: ${day.count} completions` : ''}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-end gap-2 mt-3 text-xs text-muted-foreground">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className={`w-3 h-3 rounded-sm ${getIntensity(i)}`} />
        ))}
        <span>More</span>
      </div>
    </div>
  )
}
