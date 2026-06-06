export default function SummaryCards({ summary }: { summary: any }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-2xl border border-blue-100 dark:border-blue-900/30">
        <h3 className="text-sm font-medium text-blue-600 dark:text-blue-400">
          Total Completions This Week
        </h3>
        <p className="text-3xl font-bold text-slate-900 dark:text-white mt-2">
          {summary.totalCompletions}
        </p>
      </div>

      <div className="p-6 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-2xl border border-green-100 dark:border-green-900/30">
        <h3 className="text-sm font-medium text-green-600 dark:text-green-400">
          Most Consistent Habit
        </h3>
        <p className="text-xl font-bold text-slate-900 dark:text-white mt-2 truncate">
          {summary.mostConsistentHabit || 'No data yet'}
        </p>
      </div>

      <div className="p-6 bg-gradient-to-br from-red-50 to-orange-50 dark:from-red-900/20 dark:to-orange-900/20 rounded-2xl border border-red-100 dark:border-red-900/30">
        <h3 className="text-sm font-medium text-red-600 dark:text-red-400">Needs Attention</h3>
        <p className="text-xl font-bold text-slate-900 dark:text-white mt-2 truncate">
          {summary.mostSkippedHabit || 'Looking good!'}
        </p>
      </div>
    </div>
  )
}
