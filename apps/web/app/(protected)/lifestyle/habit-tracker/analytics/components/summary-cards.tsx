import { CheckCircle2, TrendingUp, Zap } from 'lucide-react'

interface SummaryCardsProps {
  summary: {
    totalCompletions: number
    mostConsistentHabit: string | null
    mostSkippedHabit: string | null
  }
}

export default function SummaryCards({ summary }: SummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div className="glass-tier-2 border border-border rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            This Week
          </span>
          <div className="w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center">
            <CheckCircle2 size={14} className="text-primary" />
          </div>
        </div>
        <p className="text-3xl font-bold text-foreground">{summary.totalCompletions}</p>
        <p className="text-xs text-muted-foreground mt-1">total completions</p>
      </div>

      <div className="glass-tier-2 border border-border rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Most Consistent
          </span>
          <div className="w-7 h-7 rounded-lg bg-emerald-500/15 flex items-center justify-center">
            <TrendingUp size={14} className="text-emerald-500" />
          </div>
        </div>
        <p className="text-base font-semibold text-foreground truncate">
          {summary.mostConsistentHabit || '—'}
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          {summary.mostConsistentHabit ? 'your best habit this week' : 'no data yet'}
        </p>
      </div>

      <div className="glass-tier-2 border border-border rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Needs Attention
          </span>
          <div className="w-7 h-7 rounded-lg bg-destructive/15 flex items-center justify-center">
            <Zap size={14} className="text-destructive" />
          </div>
        </div>
        <p className="text-base font-semibold text-foreground truncate">
          {summary.mostSkippedHabit || '—'}
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          {summary.mostSkippedHabit ? 'most skipped this week' : 'looking great!'}
        </p>
      </div>
    </div>
  )
}
