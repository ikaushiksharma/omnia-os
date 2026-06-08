'use client'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts'

export default function TrendsChart({
  data
}: {
  data: { habitName: string; date: string; value: number }[]
}) {
  if (!data || data.length === 0) {
    return (
      <div className="h-56 flex flex-col items-center justify-center text-muted-foreground gap-2">
        <p className="text-sm">No trend data available yet</p>
        <p className="text-xs">Complete some habits to see trends</p>
      </div>
    )
  }

  const groupedByDate: Record<string, any> = {}
  const habitNames = new Set<string>()

  data.forEach((item) => {
    if (!groupedByDate[item.date]) {
      groupedByDate[item.date] = { date: item.date }
    }
    groupedByDate[item.date][item.habitName] = item.value
    habitNames.add(item.habitName)
  })

  const chartData = Object.values(groupedByDate).sort((a, b) => a.date.localeCompare(b.date))

  // Use CSS variable-aware chart colors
  const colors = [
    'hsl(var(--chart-1))',
    'hsl(var(--chart-2))',
    'hsl(var(--chart-3))',
    'hsl(var(--chart-4))',
    'hsl(var(--chart-5))'
  ]

  // Fallback to themed raw values since CSS vars don't resolve in recharts
  const fallbackColors = ['#d2bbff', '#4cd7f6', '#ffb784', '#7c3aed', '#03b5d3']

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 5, right: 10, bottom: 5, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
          <XAxis
            dataKey="date"
            tickFormatter={(val) => val.substring(5)}
            stroke="rgba(255,255,255,0.2)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="rgba(255,255,255,0.2)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'rgba(16, 20, 21, 0.9)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '8px',
              fontSize: '12px',
              backdropFilter: 'blur(12px)'
            }}
            labelStyle={{ color: 'rgba(255,255,255,0.6)', marginBottom: '4px' }}
          />
          <Legend wrapperStyle={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)' }} />
          {Array.from(habitNames).map((name, index) => (
            <Line
              key={name}
              type="monotone"
              dataKey={name}
              stroke={fallbackColors[index % fallbackColors.length]}
              strokeWidth={2}
              dot={{ r: 3, strokeWidth: 0 }}
              activeDot={{ r: 5, strokeWidth: 0 }}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
