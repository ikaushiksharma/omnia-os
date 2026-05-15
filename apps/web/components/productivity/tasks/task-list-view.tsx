"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { tasksApi, type Project, type Task } from "@repo/api-client";
import { Flag, Trash2, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@repo/ui/lib/utils";
import { TaskDetailModal } from "./task-detail-modal";

const PRIORITY = {
  urgent: { label: "Urgent", color: "text-red-500", bg: "bg-red-500/10" },
  high: { label: "High", color: "text-orange-500", bg: "bg-orange-500/10" },
  medium: { label: "Medium", color: "text-yellow-500", bg: "bg-yellow-500/10" },
  low: { label: "Low", color: "text-green-500", bg: "bg-green-500/10" },
} as const;

type SortKey = "priority" | "dueDate" | "title" | "column";

const PRIORITY_ORDER = { urgent: 0, high: 1, medium: 2, low: 3 };

function sortTasks(tasks: Task[], sort: SortKey, project: Project): Task[] {
  return [...tasks].sort((a, b) => {
    if (sort === "priority") {
      return (
        (PRIORITY_ORDER[a.priority as keyof typeof PRIORITY_ORDER] ?? 2) -
        (PRIORITY_ORDER[b.priority as keyof typeof PRIORITY_ORDER] ?? 2)
      );
    }
    if (sort === "dueDate") {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    }
    if (sort === "column") {
      const colA = project.columns.findIndex((c) => c.id === a.columnId);
      const colB = project.columns.findIndex((c) => c.id === b.columnId);
      return colA - colB;
    }
    return a.title.localeCompare(b.title);
  });
}

function TaskRow({
  task,
  project,
  onDeleted,
  onOpen,
}: {
  task: Task;
  project: Project;
  onDeleted: (taskId: string) => void;
  onOpen: () => void;
}) {
  const p = PRIORITY[task.priority as keyof typeof PRIORITY] ?? PRIORITY.medium;
  const col = project.columns.find((c) => c.id === task.columnId);
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date();

  const deleteMutation = useMutation({
    mutationFn: () => tasksApi.deleteTask(project.id, task.id),
    onSuccess: () => onDeleted(task.id),
  });

  return (
    <div className="group relative flex border-b border-border/20 hover:bg-muted/30 transition-colors">
      <button
        type="button"
        onClick={onOpen}
        className="flex flex-1 items-center gap-3 px-4 py-2.5 text-left min-w-0"
      >
        {/* Column badge */}
        <span
          className="shrink-0 text-[10px] font-medium rounded-full px-2 py-0.5"
          style={{
            background: col?.color ? `${col.color}22` : "#94a3b822",
            color: col?.color ?? "#94a3b8",
          }}
        >
          {col?.name ?? "—"}
        </span>

        {/* Title */}
        <p className="flex-1 text-sm truncate">{task.title}</p>

        {/* Priority */}
        <span
          className={cn(
            "shrink-0 inline-flex items-center gap-1 text-[10px] font-medium rounded px-1.5 py-0.5",
            p.bg,
            p.color,
          )}
        >
          <Flag className="h-2.5 w-2.5" />
          {p.label}
        </span>

        {/* Due date */}
        {task.dueDate ? (
          <span
            className={cn(
              "shrink-0 text-[11px] rounded px-1.5 py-0.5",
              isOverdue ? "text-red-500 bg-red-500/10" : "text-muted-foreground bg-muted/40",
            )}
          >
            {new Date(task.dueDate).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            })}
          </span>
        ) : (
          <span className="shrink-0 w-16" />
        )}

        {/* Labels */}
        <div className="hidden sm:flex items-center gap-1 shrink-0 w-32 overflow-hidden">
          {task.labels.slice(0, 2).map((l) => (
            <span
              key={l}
              className="text-[10px] rounded px-1 py-0.5 bg-primary/10 text-primary/80 truncate"
            >
              {l}
            </span>
          ))}
        </div>
      </button>

      <div className="flex items-center pr-2">
        <button
          type="button"
          onClick={() => deleteMutation.mutate()}
          className="opacity-0 group-hover:opacity-60 hover:opacity-100! p-1 rounded text-muted-foreground hover:text-destructive transition-all"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function TaskListView({
  project,
  onTaskDeleted,
}: {
  project: Project;
  onTaskDeleted: (taskId: string) => void;
}) {
  const [sort, setSort] = useState<SortKey>("column");
  const [priorityFilter, setPriorityFilter] = useState<string | "">("");
  const [groupByColumn, setGroupByColumn] = useState(true);
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const allTasks = project.columns.flatMap((c) => c.tasks ?? []);
  const filtered = priorityFilter
    ? allTasks.filter((t) => t.priority === priorityFilter)
    : allTasks;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center gap-3 px-6 py-2.5 border-b border-border/30 shrink-0">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span>Sort:</span>
          {(["column", "priority", "dueDate", "title"] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setSort(key)}
              className={cn(
                "rounded-md px-2 py-0.5 capitalize transition-colors",
                sort === key ? "bg-primary/10 text-primary font-medium" : "hover:bg-muted/40",
              )}
            >
              {key === "dueDate" ? "Due date" : key}
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
          <span>Priority:</span>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-transparent border border-border/40 rounded px-1.5 py-0.5 focus:outline-none"
          >
            <option value="">All</option>
            {Object.entries(PRIORITY).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setGroupByColumn((v) => !v)}
            className={cn(
              "rounded-md px-2 py-0.5 transition-colors",
              groupByColumn ? "bg-primary/10 text-primary font-medium" : "hover:bg-muted/40",
            )}
          >
            Group by column
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Table header */}
        <div className="flex items-center gap-3 px-4 py-2 bg-muted/10 border-b border-border/30 text-[11px] font-medium text-muted-foreground uppercase tracking-wide sticky top-0">
          <span className="w-24 shrink-0">Column</span>
          <span className="flex-1">Title</span>
          <span className="shrink-0 w-20 text-right">Priority</span>
          <span className="shrink-0 w-20 text-right">Due</span>
          <span className="hidden sm:block shrink-0 w-32">Labels</span>
          <span className="w-8 shrink-0" />
        </div>

        {groupByColumn
          ? project.columns.map((col) => {
              const tasks = sortTasks(
                filtered.filter((t) => t.columnId === col.id),
                sort,
                project,
              );
              if (!tasks.length) return null;
              return (
                <ColumnGroup
                  key={col.id}
                  col={col}
                  tasks={tasks}
                  project={project}
                  onTaskDeleted={onTaskDeleted}
                  onOpenTask={(id) => setOpenTaskId(id)}
                />
              );
            })
          : sortTasks(filtered, sort, project).map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                project={project}
                onDeleted={onTaskDeleted}
                onOpen={() => setOpenTaskId(task.id)}
              />
            ))}

        {!filtered.length && (
          <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
            No tasks match the current filter
          </div>
        )}
      </div>

      {openTaskId && (
        <TaskDetailModal
          taskId={openTaskId}
          project={project}
          onClose={() => setOpenTaskId(null)}
          onDeleted={(taskId) => {
            onTaskDeleted(taskId);
            setOpenTaskId(null);
          }}
          onUpdated={() => {}}
        />
      )}
    </div>
  );
}

function ColumnGroup({
  col,
  tasks,
  project,
  onTaskDeleted,
  onOpenTask,
}: {
  col: { id: string; name: string; color: string | null };
  tasks: Task[];
  project: Project;
  onTaskDeleted: (taskId: string) => void;
  onOpenTask: (taskId: string) => void;
}) {
  const [open, setOpen] = useState(true);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-4 py-2 bg-muted/10 hover:bg-muted/20 transition-colors border-b border-border/20"
      >
        {open ? (
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
        )}
        <span className="h-2 w-2 rounded-full" style={{ background: col.color ?? "#94a3b8" }} />
        <span className="text-xs font-semibold">{col.name}</span>
        <span className="text-xs text-muted-foreground ml-1">({tasks.length})</span>
      </button>
      {open &&
        tasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            project={project}
            onDeleted={onTaskDeleted}
            onOpen={() => onOpenTask(task.id)}
          />
        ))}
    </div>
  );
}
