"use client";

import { useState, useMemo } from "react";
import { type Project, type Task } from "@repo/api-client";
import { ChevronLeft, ChevronRight, Flag, CalendarDays } from "lucide-react";
import { cn } from "@repo/ui/lib/utils";
import Link from "next/link";

// ── Types ─────────────────────────────────────────────────────────────────────

interface TaskWithMeta extends Task {
  projectId: string;
  projectName: string;
  projectColor: string;
  columnName: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const PRIORITY_LABEL: Record<string, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
};

const PRIORITY_COLOR: Record<string, string> = {
  urgent: "bg-red-500/15 text-red-600 border-red-500/30",
  high: "bg-orange-500/15 text-orange-600 border-orange-500/30",
  medium: "bg-yellow-500/15 text-yellow-600 border-yellow-500/30",
  low: "bg-green-500/15 text-green-600 border-green-500/30",
};

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export function ProductivityCalendar({ projects }: { projects: Project[] }) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selected, setSelected] = useState<Date | null>(null);
  const [filterProjectId, setFilterProjectId] = useState<string>("all");

  // Flatten all tasks with project/column metadata
  const allTasks = useMemo<TaskWithMeta[]>(() => {
    return projects.flatMap((project) =>
      project.columns.flatMap((col) =>
        (col.tasks ?? []).map((task) => ({
          ...task,
          projectId: project.id,
          projectName: project.name,
          projectColor: project.color,
          columnName: col.name,
        })),
      ),
    );
  }, [projects]);

  const filteredTasks = useMemo(() => {
    if (filterProjectId === "all") return allTasks;
    return allTasks.filter((t) => t.projectId === filterProjectId);
  }, [allTasks, filterProjectId]);

  const tasksWithDue = filteredTasks.filter((t) => t.dueDate);

  function tasksOnDay(day: number): TaskWithMeta[] {
    const date = new Date(year, month, day);
    return tasksWithDue.filter((t) => isSameDay(new Date(t.dueDate!), date));
  }

  function prevMonth() {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else setMonth((m) => m - 1);
  }

  function nextMonth() {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else setMonth((m) => m + 1);
  }

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;

  const selectedTasks = selected
    ? tasksWithDue.filter((t) => isSameDay(new Date(t.dueDate!), selected))
    : [];

  const overdueCount = tasksWithDue.filter(
    (t) => new Date(t.dueDate!) < today && !isSameDay(new Date(t.dueDate!), today),
  ).length;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* ── Toolbar ── */}
      <div className="flex items-center gap-4 px-6 py-3 border-b border-border/30 shrink-0 flex-wrap gap-y-2">
        {/* Month nav */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={prevMonth}
            className="p-1 rounded-lg hover:bg-muted/40 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <h2 className="text-sm font-semibold w-36 text-center">
            {MONTH_NAMES[month]} {year}
          </h2>
          <button
            type="button"
            onClick={nextMonth}
            className="p-1 rounded-lg hover:bg-muted/40 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setYear(today.getFullYear());
              setMonth(today.getMonth());
            }}
            className="text-xs text-muted-foreground hover:text-foreground rounded px-2 py-0.5 hover:bg-muted/40 transition-colors"
          >
            Today
          </button>
        </div>

        {/* Project filter */}
        <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
          {overdueCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 text-red-600 border border-red-500/20 px-2 py-0.5 text-[11px] font-medium">
              {overdueCount} overdue
            </span>
          )}
          <span>Project:</span>
          <select
            value={filterProjectId}
            onChange={(e) => setFilterProjectId(e.target.value)}
            className="bg-transparent border border-border/40 rounded px-1.5 py-0.5 focus:outline-none text-foreground"
          >
            <option value="all">All projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Calendar body ── */}
      <div className="flex flex-1 overflow-hidden">
        {/* Grid */}
        <div className="flex-1 flex flex-col overflow-hidden px-6 py-4">
          {/* Day names */}
          <div className="grid grid-cols-7 gap-px mb-1 shrink-0">
            {DAY_NAMES.map((d) => (
              <div
                key={d}
                className="text-center text-[11px] font-medium text-muted-foreground py-1"
              >
                {d}
              </div>
            ))}
          </div>

          {/* Cells */}
          <div className="grid grid-cols-7 gap-px flex-1 overflow-hidden">
            {Array.from({ length: totalCells }).map((_cell, i) => {
              const dayNum = i - firstDay + 1;
              const isValid = dayNum >= 1 && dayNum <= daysInMonth;
              const date = isValid ? new Date(year, month, dayNum) : null;
              const isToday = date ? isSameDay(date, today) : false;
              const isSelected = date && selected ? isSameDay(date, selected) : false;
              const dayTasks = isValid ? tasksOnDay(dayNum) : [];
              const isPast = date ? date < today && !isSameDay(date, today) : false;

              return (
                <button
                  key={isValid ? `day-${year}-${month}-${dayNum}` : `blank-${i}`}
                  type="button"
                  disabled={!isValid}
                  onClick={() => {
                    if (date) setSelected(isSelected ? null : date);
                  }}
                  className={cn(
                    "relative flex flex-col min-h-[70px] p-1 rounded-lg border text-left transition-colors",
                    !isValid && "opacity-0 pointer-events-none",
                    isSelected
                      ? "border-primary/60 bg-primary/5"
                      : isToday
                        ? "border-primary/30 bg-primary/5"
                        : isPast && dayTasks.length > 0
                          ? "border-red-500/20 hover:bg-muted/30"
                          : "border-border/20 hover:bg-muted/30",
                  )}
                >
                  <span
                    className={cn(
                      "text-[11px] font-medium self-start mb-0.5 h-5 w-5 flex items-center justify-center rounded-full",
                      isToday && "bg-primary text-primary-foreground",
                      !isToday && isPast && "text-muted-foreground/50",
                      !isToday && !isPast && "text-muted-foreground",
                    )}
                  >
                    {isValid ? dayNum : ""}
                  </span>

                  <div className="flex flex-col gap-0.5 overflow-hidden w-full">
                    {dayTasks.slice(0, 2).map((t) => (
                      <div
                        key={t.id}
                        className="text-[9px] truncate rounded px-1 py-px border flex items-center gap-0.5"
                        style={{
                          background: `${t.projectColor}18`,
                          borderColor: `${t.projectColor}40`,
                          color: t.projectColor,
                        }}
                      >
                        <span
                          className="inline-block h-1.5 w-1.5 rounded-full shrink-0"
                          style={{ background: t.projectColor }}
                        />
                        {t.title}
                      </div>
                    ))}
                    {dayTasks.length > 2 && (
                      <span className="text-[9px] text-muted-foreground px-1">
                        +{dayTasks.length - 2} more
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Side panel */}
        {selected ? (
          <div className="w-72 shrink-0 border-l border-border/40 flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-border/30 shrink-0">
              <p className="text-sm font-semibold">
                {selected.toLocaleDateString(undefined, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {selectedTasks.length} task{selectedTasks.length !== 1 ? "s" : ""} due
              </p>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {selectedTasks.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-6">No tasks due</p>
              ) : (
                selectedTasks.map((task) => (
                  <Link
                    key={task.id}
                    href={`/productivity/projects/${task.projectId}`}
                    className="block rounded-xl border border-border/30 bg-card/60 p-3 space-y-2 hover:border-border/60 hover:bg-card/80 transition-colors"
                  >
                    {/* Project badge */}
                    <div className="flex items-center gap-1.5">
                      <span
                        className="inline-block h-2 w-2 rounded-full shrink-0"
                        style={{ background: task.projectColor }}
                      />
                      <span className="text-[10px] font-medium text-muted-foreground truncate">
                        {task.projectName}
                      </span>
                    </div>

                    <p className="text-sm font-medium leading-snug">{task.title}</p>

                    {task.description && (
                      <p className="text-[11px] text-muted-foreground line-clamp-2">
                        {task.description}
                      </p>
                    )}

                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          "inline-flex items-center gap-0.5 text-[10px] font-medium rounded px-1 py-0.5 border",
                          PRIORITY_COLOR[task.priority] ?? PRIORITY_COLOR.medium,
                        )}
                      >
                        <Flag className="h-2.5 w-2.5" />
                        {PRIORITY_LABEL[task.priority] ?? task.priority}
                      </span>
                      <span
                        className="text-[10px] rounded-full px-1.5 py-0.5"
                        style={{
                          background: `${task.projectColor}22`,
                          color: task.projectColor,
                        }}
                      >
                        {task.columnName}
                      </span>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        ) : (
          // Empty state hint when nothing is selected
          <div className="w-72 shrink-0 border-l border-border/40 flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <CalendarDays className="h-8 w-8 opacity-20" />
            <p className="text-xs text-center px-4">Click a day to see tasks due</p>
          </div>
        )}
      </div>
    </div>
  );
}
