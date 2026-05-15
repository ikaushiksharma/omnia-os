"use client";

import { useState } from "react";
import { type Project, type Task } from "@repo/api-client";
import { ChevronLeft, ChevronRight, Flag } from "lucide-react";
import { cn } from "@repo/ui/lib/utils";

const PRIORITY_COLOR: Record<string, string> = {
  urgent: "bg-red-500/15 text-red-600 border-red-500/30",
  high: "bg-orange-500/15 text-orange-600 border-orange-500/30",
  medium: "bg-yellow-500/15 text-yellow-600 border-yellow-500/30",
  low: "bg-green-500/15 text-green-600 border-green-500/30",
};

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function TaskCalendarView({ project }: { project: Project }) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selected, setSelected] = useState<Date | null>(null);

  const allTasks = project.columns.flatMap((c) => c.tasks ?? []);
  const tasksWithDue = allTasks.filter((t) => t.dueDate);

  function tasksOnDay(day: number): Task[] {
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

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfWeek(year, month); // 0 = Sun
  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;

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

  const selectedTasks = selected
    ? tasksWithDue.filter((t) => isSameDay(new Date(t.dueDate!), selected))
    : [];

  return (
    <div className="flex h-full gap-0 overflow-hidden">
      {/* Calendar grid */}
      <div className="flex-1 flex flex-col overflow-hidden px-6 py-4">
        {/* Header */}
        <div className="flex items-center gap-4 mb-4 shrink-0">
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
            className="ml-2 text-xs text-muted-foreground hover:text-foreground rounded px-2 py-0.5 hover:bg-muted/40 transition-colors"
          >
            Today
          </button>
        </div>

        {/* Day names row */}
        <div className="grid grid-cols-7 gap-px mb-1 shrink-0">
          {DAY_NAMES.map((d) => (
            <div key={d} className="text-center text-[11px] font-medium text-muted-foreground py-1">
              {d}
            </div>
          ))}
        </div>

        {/* Grid cells */}
        <div className="grid grid-cols-7 gap-px flex-1 overflow-hidden">
          {Array.from({ length: totalCells }).map((_cell, i) => {
            const dayNum = i - firstDay + 1;
            const isValid = dayNum >= 1 && dayNum <= daysInMonth;
            const date = isValid ? new Date(year, month, dayNum) : null;
            const isToday = date ? isSameDay(date, today) : false;
            const isSelected = date && selected ? isSameDay(date, selected) : false;
            const dayTasks = isValid ? tasksOnDay(dayNum) : [];

            return (
              <button
                key={`cell-${year}-${month}-${i}`}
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
                      : "border-border/20 hover:bg-muted/30",
                )}
              >
                <span
                  className={cn(
                    "text-[11px] font-medium self-start mb-0.5 h-5 w-5 flex items-center justify-center rounded-full",
                    isToday && "bg-primary text-primary-foreground",
                    !isToday && "text-muted-foreground",
                  )}
                >
                  {isValid ? dayNum : ""}
                </span>

                <div className="flex flex-col gap-0.5 overflow-hidden">
                  {dayTasks.slice(0, 2).map((t) => (
                    <div
                      key={t.id}
                      className={cn(
                        "text-[9px] truncate rounded px-1 py-px border",
                        PRIORITY_COLOR[t.priority] ?? PRIORITY_COLOR.medium,
                      )}
                    >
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

      {/* Side panel: selected day tasks */}
      {selected && (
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
              selectedTasks.map((task) => {
                const col = project.columns.find((c) => c.id === task.columnId);
                const p = PRIORITY_COLOR[task.priority] ?? PRIORITY_COLOR.medium;
                return (
                  <div
                    key={task.id}
                    className="rounded-xl border border-border/30 bg-card/60 p-3 space-y-1.5"
                  >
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
                          p,
                        )}
                      >
                        <Flag className="h-2.5 w-2.5" />
                        {task.priority}
                      </span>
                      {col && (
                        <span
                          className="text-[10px] rounded-full px-1.5 py-0.5"
                          style={{
                            background: col.color ? `${col.color}22` : "#94a3b822",
                            color: col.color ?? "#94a3b8",
                          }}
                        >
                          {col.name}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
