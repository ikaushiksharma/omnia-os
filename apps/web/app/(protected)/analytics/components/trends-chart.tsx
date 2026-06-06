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
      <div className="h-64 flex items-center justify-center text-slate-500">
        No trend data available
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
  const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis
            dataKey="date"
            tickFormatter={(val) => val.substring(5)}
            stroke="#94a3b8"
            fontSize={12}
            tickLine={false}
          />
          <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
          <Tooltip
            contentStyle={{
              borderRadius: '8px',
              border: 'none',
              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
            }}
          />
          <Legend />
          {Array.from(habitNames).map((name, index) => (
            <Line
              key={name}
              type="monotone"
              dataKey={name}
              stroke={colors[index % colors.length]}
              strokeWidth={3}
              dot={{ r: 4, strokeWidth: 2 }}
              activeDot={{ r: 6 }}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
