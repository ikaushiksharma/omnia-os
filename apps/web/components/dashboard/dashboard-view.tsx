'use client'

import { dashboardApi, notesApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/components/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@repo/ui/components/chart'
import { Skeleton } from '@repo/ui/components/skeleton'
import { cn } from '@repo/ui/lib/utils'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  LayoutDashboard,
  LayoutList,
  Mail,
  Notebook,
  Sparkles,
  TrendingUp
} from 'lucide-react'
import Link from 'next/link'
import React, { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Label, Pie, PieChart, XAxis, YAxis } from 'recharts'
import { useSession } from '@/lib/auth-client'

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

const PRIORITY_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  urgent: { label: 'Urgent', color: 'hsl(var(--destructive))', bg: 'bg-destructive/10' },
  high: { label: 'High', color: 'hsl(var(--orange-500, 24.6 95% 53.1%))', bg: 'bg-orange-500/10' },
  medium: { label: 'Medium', color: 'hsl(var(--warning))', bg: 'bg-warning/10' },
  low: { label: 'Low', color: 'hsl(var(--blue-500, 221.2 83.2% 53.3%))', bg: 'bg-blue-400/10' }
}

const StatCard = React.memo(function StatCard({
  title,
  value,
  icon: Icon,
  href,
  loading,
  description,
  accent
}: {
  title: string
  value: number | string
  icon: React.ElementType
  href: string
  loading: boolean
  description?: string
  accent: string
}) {
  return (
    <Link href={href}>
      <Card className="hover:bg-accent/30 transition-colors cursor-pointer h-full">
        <CardContent className="pt-6 pb-5">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {title}
              </p>
              {loading ? (
                <Skeleton className="h-9 w-16" />
              ) : (
                <p className="text-3xl font-bold">{value}</p>
              )}
              {description && <p className="text-xs text-muted-foreground">{description}</p>}
            </div>
            <div className={cn('p-2.5 rounded-xl', accent)}>
              <Icon className="size-5" />
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
})

export function DashboardView() {
  const { data: session } = useSession()
  const firstName = useMemo(
    () => session?.user?.name?.split(' ')[0] ?? 'there',
    [session?.user?.name]
  )

  const { data: dashboardData, isLoading: dashboardLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: dashboardApi.getDashboardData
  })

  const { data: briefing, isLoading: briefingLoading } = useQuery({
    queryKey: ['briefing', new Date().toDateString()],
    queryFn: dashboardApi.getBriefing,
    staleTime: 5 * 60_000
  })

  const [briefingOpen, setBriefingOpen] = useState(true)

  const { data: notes = [], isLoading: notesLoading } = useQuery({
    queryKey: ['notes'],
    queryFn: notesApi.getAll
  })

  const recentNotes = useMemo(
    () =>
      [...notes]
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 4),
    [notes]
  )

  const today = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric'
      }),
    []
  )

  const stats = dashboardData?.stats
  const taskStats = dashboardData?.tasks
  const projects = useMemo(() => dashboardData?.projects ?? [], [dashboardData?.projects])

  const taskStatusData = useMemo(
    () => [
      { name: 'Completed', value: taskStats?.completed || 0, fill: 'hsl(var(--primary))' },
      { name: 'Open', value: taskStats?.open || 0, fill: 'hsl(var(--muted-foreground)/0.3)' }
    ],
    [taskStats?.completed, taskStats?.open]
  )

  const priorityChartData = useMemo(
    () =>
      taskStats?.priorityBreakdown.map((p) => ({
        name: PRIORITY_CONFIG[p.priority]?.label || p.priority,
        value: p.count,
        fill: PRIORITY_CONFIG[p.priority]?.color
      })) || [],
    [taskStats?.priorityBreakdown]
  )

  return (
    <div className="space-y-8 p-4 sm:p-6 lg:p-8">
      {/* ── Greeting ── */}
      <div>
        <p className="text-sm text-muted-foreground">{today}</p>
        <h1 className="text-3xl font-bold mt-0.5">
          {getGreeting()}, {firstName} 👋
        </h1>
      </div>

      {/* ── Today's Briefing ── */}
      <Card>
        <CardHeader className="pb-2 cursor-pointer" onClick={() => setBriefingOpen((o) => !o)}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-primary" />
              <CardTitle className="text-base">Today's Briefing</CardTitle>
            </div>
            {briefingOpen ? (
              <ChevronUp className="size-4 text-muted-foreground" />
            ) : (
              <ChevronDown className="size-4 text-muted-foreground" />
            )}
          </div>
        </CardHeader>
        {briefingOpen && (
          <CardContent>
            {briefingLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ) : briefing ? (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">{briefing.summary}</p>
                {briefing.taskHighlights.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-foreground mb-1">Task highlights</p>
                    <ul className="space-y-1">
                      {briefing.taskHighlights.map((t) => (
                        <li
                          key={t.id}
                          className="text-xs text-muted-foreground flex items-center gap-1.5"
                        >
                          <span
                            className={cn(
                              'h-1.5 w-1.5 rounded-full shrink-0',
                              t.priority === 'urgent'
                                ? 'bg-destructive'
                                : t.priority === 'high'
                                  ? 'bg-orange-400'
                                  : 'bg-muted-foreground'
                            )}
                          />
                          {t.title}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {briefing.habitReminders.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-foreground mb-1">Habits pending</p>
                    <p className="text-xs text-muted-foreground">
                      {briefing.habitReminders.map((h) => h.name).join(', ')}
                    </p>
                  </div>
                )}
                {briefing.emailAlerts.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-foreground mb-1 flex items-center gap-1">
                      <Mail className="size-3" /> Urgent emails
                    </p>
                    <ul className="space-y-1">
                      {briefing.emailAlerts.map((e) => (
                        <li key={e.id} className="text-xs text-muted-foreground truncate">
                          {e.subject} — {e.fromEmail}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : null}
          </CardContent>
        )}
      </Card>

      {/* ── Stats row ── */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Notes"
          value={stats?.notesCount ?? 0}
          icon={Notebook}
          href="/productivity/notes"
          loading={dashboardLoading}
          description="total notes"
          accent="bg-violet-500/15 text-violet-500"
        />
        <StatCard
          title="Open Tasks"
          value={stats?.openTasksCount ?? 0}
          icon={LayoutList}
          href="/productivity/todo"
          loading={dashboardLoading}
          description={`${stats?.completedTasksCount ?? 0} completed`}
          accent="bg-blue-500/15 text-blue-500"
        />
        <StatCard
          title="Projects"
          value={stats?.projectsCount ?? 0}
          icon={LayoutDashboard}
          href="/productivity/projects"
          loading={dashboardLoading}
          description={`${stats?.totalProjectTasks ?? 0} total tasks`}
          accent="bg-emerald-500/15 text-emerald-500"
        />
        <StatCard
          title="Watchlist"
          value={stats?.watchlistCount ?? 0}
          icon={Bookmark}
          href="/lifestyle/watchlist"
          loading={dashboardLoading}
          description="movies & shows"
          accent="bg-pink-500/15 text-pink-500"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* ── Task priority breakdown ── */}
        <Card className="flex flex-col">
          <CardHeader className="pb-2 items-start">
            <div className="flex w-full items-center justify-between">
              <div>
                <CardTitle className="text-base">Task Priority</CardTitle>
                <CardDescription>Open tasks by priority level</CardDescription>
              </div>
              <TrendingUp className="size-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent className="flex-1 pb-0">
            {dashboardLoading ? (
              <div className="space-y-3 mt-4">
                {['a', 'b', 'c', 'd'].map((k) => (
                  <Skeleton key={k} className="h-7 w-full" />
                ))}
              </div>
            ) : (
              <div className="h-[200px] w-full mt-4">
                <ChartContainer
                  config={{
                    value: { label: 'Tasks' }
                  }}
                  className="h-full w-full"
                >
                  <BarChart
                    data={priorityChartData}
                    margin={{ top: 0, right: 0, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid
                      vertical={false}
                      strokeDasharray="3 3"
                      className="stroke-muted"
                    />
                    <XAxis
                      dataKey="name"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={10}
                      className="text-xs text-muted-foreground"
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tickMargin={10}
                      allowDecimals={false}
                      className="text-xs text-muted-foreground"
                    />
                    <ChartTooltip
                      cursor={{ fill: 'var(--accent)', opacity: 0.2 }}
                      content={<ChartTooltipContent hideLabel />}
                    />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={40}>
                      {priorityChartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ChartContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── Task completion ring ── */}
        <Card className="flex flex-col">
          <CardHeader className="pb-2">
            <div className="flex w-full items-center justify-between">
              <div>
                <CardTitle className="text-base">Task Progress</CardTitle>
                <CardDescription>Completed vs open overall</CardDescription>
              </div>
              <CheckCircle2 className="size-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-center">
            {dashboardLoading ? (
              <div className="flex items-center justify-center h-[200px]">
                <Skeleton className="h-32 w-32 rounded-full" />
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center justify-center gap-8 h-full min-h-[200px]">
                <div className="h-[160px] w-[160px]">
                  <ChartContainer
                    config={{
                      Completed: { label: 'Completed', color: 'hsl(var(--primary))' },
                      Open: { label: 'Open', color: 'hsl(var(--muted))' }
                    }}
                    className="h-full w-full mx-auto"
                  >
                    <PieChart>
                      <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                      <Pie
                        data={taskStatusData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={60}
                        outerRadius={80}
                        strokeWidth={5}
                        stroke="hsl(var(--card))"
                        paddingAngle={2}
                      >
                        <Label
                          content={({ viewBox }) => {
                            if (viewBox && 'cx' in viewBox && 'cy' in viewBox) {
                              const pct =
                                taskStats && taskStats.total > 0
                                  ? Math.round((taskStats.completed / taskStats.total) * 100)
                                  : 0
                              return (
                                <text
                                  x={viewBox.cx}
                                  y={viewBox.cy}
                                  textAnchor="middle"
                                  dominantBaseline="middle"
                                >
                                  <tspan
                                    x={viewBox.cx}
                                    y={viewBox.cy}
                                    className="fill-foreground text-3xl font-bold"
                                  >
                                    {pct}%
                                  </tspan>
                                  <tspan
                                    x={viewBox.cx}
                                    y={(viewBox.cy || 0) + 24}
                                    className="fill-muted-foreground text-xs"
                                  >
                                    Done
                                  </tspan>
                                </text>
                              )
                            }
                          }}
                        />
                      </Pie>
                    </PieChart>
                  </ChartContainer>
                </div>

                <div className="space-y-3 w-full sm:w-auto min-w-[140px]">
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="inline-block h-3 w-3 rounded-full bg-primary" />
                      <span className="text-muted-foreground">Completed</span>
                    </div>
                    <span className="font-semibold">{taskStats?.completed || 0}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="inline-block h-3 w-3 rounded-full bg-muted-foreground/30" />
                      <span className="text-muted-foreground">Open</span>
                    </div>
                    <span className="font-semibold">{taskStats?.open || 0}</span>
                  </div>
                  <div className="border-t pt-3 flex items-center justify-between gap-4 text-sm">
                    <span className="text-muted-foreground font-medium">Total</span>
                    <span className="font-bold">{taskStats?.total || 0}</span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Recent Notes ── */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Recent Notes</CardTitle>
              <CardDescription>Your latest updates</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/productivity/notes" className="flex items-center gap-1">
                View all <ArrowRight className="size-3" />
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {notesLoading ? (
            <div className="space-y-2">
              {['a', 'b', 'c'].map((k) => (
                <Skeleton key={k} className="h-14 w-full" />
              ))}
            </div>
          ) : recentNotes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground gap-2">
              <FileText className="size-8 opacity-40" />
              <p className="text-sm">No notes yet.</p>
              <Button size="sm" variant="outline" asChild>
                <Link href="/productivity/notes">Create your first note</Link>
              </Button>
            </div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {recentNotes.map((note) => (
                <Link
                  key={note.id}
                  href={`/productivity/notes/${note.id}`}
                  className="group flex flex-col gap-1 rounded-lg border px-4 py-3 hover:bg-accent/30 transition-colors"
                >
                  <p className="text-sm font-medium leading-none truncate group-hover:text-primary transition-colors">
                    {note.title || 'Untitled'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(note.updatedAt).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </p>
                  {note?.tags?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-0.5">
                      {note.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="inline-block rounded px-1.5 py-0.5 text-[10px] bg-primary/10 text-primary"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Projects quick view ── */}
      {!dashboardLoading && projects.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">Projects</CardTitle>
                <CardDescription>Active project boards</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/productivity/projects" className="flex items-center gap-1">
                  View all <ArrowRight className="size-3" />
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {projects.slice(0, 6).map((p) => (
                <Link
                  key={p.id}
                  href={`/productivity/projects/${p.id}`}
                  className="flex items-center gap-3 rounded-lg border px-4 py-3 hover:bg-accent/30 transition-colors group"
                >
                  <span
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: p.color || 'hsl(var(--primary))' }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">
                      {p.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {p.tasksCount} task{p.tasksCount !== 1 ? 's' : ''}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
