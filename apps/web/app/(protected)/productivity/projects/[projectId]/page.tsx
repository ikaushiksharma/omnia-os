"use client";

import { useState, use } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { tasksApi, type Project } from "@repo/api-client";
import { KanbanBoard } from "@/components/productivity/tasks/kanban-board";
import { TaskListView } from "@/components/productivity/tasks/task-list-view";
import { TaskCalendarView } from "@/components/productivity/tasks/task-calendar-view";
import {
  LayoutDashboard,
  List,
  CalendarDays,
  Folder,
  ArrowLeft,
  Pencil,
  Check,
  X,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@repo/ui/lib/utils";
import { useMutation } from "@tanstack/react-query";

type View = "kanban" | "list" | "calendar";

const VIEWS: { id: View; label: string; Icon: React.ElementType }[] = [
  { id: "kanban", label: "Kanban", Icon: LayoutDashboard },
  { id: "list", label: "List", Icon: List },
  { id: "calendar", label: "Calendar", Icon: CalendarDays },
];

function EditableTitle({ project }: { project: Project }) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(project.name);

  const mutation = useMutation({
    mutationFn: () => tasksApi.updateProject(project.id, { name: value }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project", project.id] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      setEditing(false);
    },
  });

  if (editing) {
    return (
      <div className="flex items-center gap-1.5">
        <input
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") mutation.mutate();
            if (e.key === "Escape") {
              setEditing(false);
              setValue(project.name);
            }
          }}
          className="text-lg font-semibold bg-transparent border-b border-primary/50 focus:outline-none w-56"
        />
        <button
          type="button"
          onClick={() => mutation.mutate()}
          className="p-1 hover:text-primary transition-colors"
        >
          <Check className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            setEditing(false);
            setValue(project.name);
          }}
          className="p-1 hover:text-destructive transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 group">
      <h1 className="text-lg font-semibold">{project.name}</h1>
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="opacity-0 group-hover:opacity-60 hover:opacity-100! p-1 rounded text-muted-foreground transition-opacity"
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function ProjectDetailInner({ project }: { project: Project }) {
  const qc = useQueryClient();
  const [view, setView] = useState<View>("kanban");
  const allTasks = project.columns.flatMap((c) => c.tasks ?? []);

  // Sync project state when tasks are deleted from list view
  function handleTaskDeleted(_taskId: string) {
    qc.invalidateQueries({ queryKey: ["project", project.id] });
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-3 border-b border-border/40 shrink-0">
        <Link
          href="/productivity/projects"
          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>

        <div
          className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: `${project.color}22` }}
        >
          <Folder className="h-3.5 w-3.5" style={{ color: project.color }} />
        </div>

        <EditableTitle project={project} />

        {project.description && (
          <span className="text-xs text-muted-foreground hidden sm:block">
            {project.description}
          </span>
        )}

        <div className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
          <span>
            {allTasks.length} task{allTasks.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* View switcher */}
        <div className="flex items-center rounded-lg border border-border/40 bg-muted/20 p-0.5">
          {VIEWS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                view === id
                  ? "bg-background shadow-sm text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* View content */}
      <div className="flex-1 overflow-hidden">
        {view === "kanban" && <KanbanBoard project={project} />}
        {view === "list" && <TaskListView project={project} onTaskDeleted={handleTaskDeleted} />}
        {view === "calendar" && <TaskCalendarView project={project} />}
      </div>
    </div>
  );
}

export default function ProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = use(params);

  const {
    data: project,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => tasksApi.getProject(projectId),
    staleTime: 30_000,
  });

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <LayoutDashboard className="h-8 w-8 opacity-30 animate-pulse" />
          <p className="text-sm">Loading project…</p>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center text-muted-foreground">
          <p className="text-sm">Project not found</p>
          <Link
            href="/productivity/projects"
            className="text-xs text-primary mt-2 inline-block hover:underline"
          >
            ← Back to projects
          </Link>
        </div>
      </div>
    );
  }

  return <ProjectDetailInner project={project} />;
}
