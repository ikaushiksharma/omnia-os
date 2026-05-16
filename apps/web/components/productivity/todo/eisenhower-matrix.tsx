"use client";

import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { tasksApi, type TaskWithProject } from "@repo/api-client";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import { useDroppable } from "@dnd-kit/core";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "@repo/ui/lib/utils";
import { LayoutGrid, AlertCircle, Calendar, Users, Archive } from "lucide-react";
import { QuickAddBar } from "./quick-add-bar";

// ── Quadrant config ───────────────────────────────────────────────────────────

interface Quadrant {
  id: string;
  label: string;
  subtitle: string;
  isUrgent: boolean;
  isImportant: boolean;
  color: string;
  borderColor: string;
  bgColor: string;
  Icon: React.ElementType;
}

const QUADRANTS: Quadrant[] = [
  {
    id: "do-first",
    label: "Do First",
    subtitle: "Urgent & Important",
    isUrgent: true,
    isImportant: true,
    color: "text-red-500",
    borderColor: "border-red-500/30",
    bgColor: "bg-red-500/5",
    Icon: AlertCircle,
  },
  {
    id: "schedule",
    label: "Schedule",
    subtitle: "Not Urgent & Important",
    isUrgent: false,
    isImportant: true,
    color: "text-blue-500",
    borderColor: "border-blue-500/30",
    bgColor: "bg-blue-500/5",
    Icon: Calendar,
  },
  {
    id: "delegate",
    label: "Delegate",
    subtitle: "Urgent & Not Important",
    isUrgent: true,
    isImportant: false,
    color: "text-yellow-500",
    borderColor: "border-yellow-500/30",
    bgColor: "bg-yellow-500/5",
    Icon: Users,
  },
  {
    id: "eliminate",
    label: "Eliminate",
    subtitle: "Not Urgent & Not Important",
    isUrgent: false,
    isImportant: false,
    color: "text-muted-foreground",
    borderColor: "border-border/40",
    bgColor: "bg-muted/5",
    Icon: Archive,
  },
];

// ── Draggable task card ────────────────────────────────────────────────────────

function DraggableTaskCard({ task, isDragging }: { task: TaskWithProject; isDragging?: boolean }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id: task.id });

  const style = transform ? { transform: CSS.Translate.toString(transform) } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={cn(
        "rounded-lg border border-border/40 bg-card px-3 py-2 cursor-grab active:cursor-grabbing select-none",
        "hover:border-border/70 hover:shadow-sm transition-all text-left",
        isDragging && "opacity-50",
      )}
    >
      <p className="text-sm font-medium leading-tight line-clamp-2">{task.title}</p>
      <div className="flex items-center gap-1.5 mt-1.5">
        <div
          className="h-1.5 w-1.5 rounded-full shrink-0"
          style={{ backgroundColor: task.project.color }}
        />
        <span className="text-[10px] text-muted-foreground truncate">{task.project.name}</span>
        {task.dueDate && (
          <span className="ml-auto text-[10px] text-muted-foreground shrink-0">
            {new Date(task.dueDate).toLocaleDateString([], { month: "short", day: "numeric" })}
          </span>
        )}
      </div>
    </div>
  );
}

// ── Overlay card (shown while dragging) ─────────────────────────────────────

function TaskOverlayCard({ task }: { task: TaskWithProject }) {
  return (
    <div className="rounded-lg border border-primary/50 bg-card px-3 py-2 shadow-xl rotate-2 w-48 opacity-95">
      <p className="text-sm font-medium leading-tight line-clamp-2">{task.title}</p>
    </div>
  );
}

// ── Droppable quadrant ────────────────────────────────────────────────────────

function QuadrantPanel({
  quadrant,
  tasks,
  activeId,
}: {
  quadrant: Quadrant;
  tasks: TaskWithProject[];
  activeId: string | null;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: quadrant.id });
  const { Icon } = quadrant;

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex flex-col rounded-xl border p-3 min-h-48 transition-all",
        quadrant.borderColor,
        quadrant.bgColor,
        isOver && "ring-2 ring-primary/40 ring-inset",
      )}
    >
      {/* Quadrant header */}
      <div className="flex items-center gap-1.5 mb-3">
        <Icon className={cn("h-3.5 w-3.5 shrink-0", quadrant.color)} />
        <div>
          <p className={cn("text-xs font-semibold", quadrant.color)}>{quadrant.label}</p>
          <p className="text-[10px] text-muted-foreground">{quadrant.subtitle}</p>
        </div>
        <span className="ml-auto text-[10px] text-muted-foreground">{tasks.length}</span>
      </div>

      {/* Tasks */}
      <div className="flex flex-col gap-1.5 flex-1">
        {tasks.map((task) => (
          <DraggableTaskCard key={task.id} task={task} isDragging={activeId === task.id} />
        ))}
        {tasks.length === 0 && (
          <div
            className={cn(
              "flex-1 flex items-center justify-center rounded-lg border-2 border-dashed min-h-24",
              isOver ? "border-primary/40 bg-primary/5" : "border-border/20",
            )}
          >
            <p className="text-[11px] text-muted-foreground/50">Drop tasks here</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Unclassified sidebar ──────────────────────────────────────────────────────

function UnclassifiedSidebar({ tasks }: { tasks: TaskWithProject[] }) {
  if (tasks.length === 0) return null;
  return (
    <div className="flex flex-col gap-2 min-w-48 max-w-56">
      <p className="text-xs font-medium text-muted-foreground px-1">
        Unclassified ({tasks.length})
      </p>
      {tasks.map((task) => (
        <DraggableTaskCard key={task.id} task={task} />
      ))}
    </div>
  );
}

// ── Main view ─────────────────────────────────────────────────────────────────

export function EisenhowerMatrix() {
  const qc = useQueryClient();
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["eisenhower"],
    queryFn: tasksApi.getEisenhowerTasks,
  });

  const updateMatrix = useMutation({
    mutationFn: ({
      task,
      isUrgent,
      isImportant,
    }: {
      task: TaskWithProject;
      isUrgent: boolean;
      isImportant: boolean;
    }) => tasksApi.updateTask(task.projectId, task.id, { isUrgent, isImportant }),
    onMutate: async ({ task, isUrgent, isImportant }) => {
      await qc.cancelQueries({ queryKey: ["eisenhower"] });
      const prev = qc.getQueryData<TaskWithProject[]>(["eisenhower"]);
      qc.setQueryData<TaskWithProject[]>(["eisenhower"], (old = []) =>
        old.map((t) => (t.id === task.id ? { ...t, isUrgent, isImportant } : t)),
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(["eisenhower"], ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["eisenhower"] }),
  });

  const activeTask = activeId ? tasks.find((t) => t.id === activeId) : null;

  const handleDragStart = useCallback((e: DragStartEvent) => {
    setActiveId(String(e.active.id));
  }, []);

  const handleDragEnd = useCallback(
    (e: DragEndEvent) => {
      setActiveId(null);
      const { active, over } = e;
      if (!over) return;
      const task = tasks.find((t) => t.id === active.id);
      if (!task) return;
      const quadrant = QUADRANTS.find((q) => q.id === over.id);
      if (!quadrant) return;
      if (task.isUrgent === quadrant.isUrgent && task.isImportant === quadrant.isImportant) return;
      updateMatrix.mutate({ task, isUrgent: quadrant.isUrgent, isImportant: quadrant.isImportant });
    },
    [tasks, updateMatrix],
  );

  // Partition tasks into quadrants + unclassified
  const getQuadrantTasks = (q: Quadrant) =>
    tasks.filter((t) => {
      // A task is "classified" if at least one flag was explicitly set
      const isClassified =
        t.isUrgent ||
        t.isImportant ||
        tasks.some((x) => x.id === t.id && (x.isUrgent !== false || x.isImportant !== false));
      return t.isUrgent === q.isUrgent && t.isImportant === q.isImportant;
    });

  // Unclassified: both flags are false and no explicit classification was ever made
  // We treat "both false" as the Eliminate quadrant, not truly unclassified,
  // so we only surface unclassified tasks as a helper if user hasn't touched any flags
  const unclassified = tasks.filter((t) => !t.isUrgent && !t.isImportant && !t.recurrenceParentId);

  // Eliminate quadrant gets tasks where both are explicitly false
  // For unclassified, we just show them in the Eliminate quadrant for simplicity
  // since default is false/false

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3 p-4 h-full">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="rounded-xl border border-border/30 bg-muted/20 animate-pulse min-h-48"
          />
        ))}
      </div>
    );
  }

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="flex flex-col gap-3 h-full p-4">
        {/* Quick add */}
        <QuickAddBar placeholder="Add a personal task to the matrix…" />
        {/* 2×2 Grid */}
        <div className="flex-1 grid grid-cols-2 gap-3">
          {QUADRANTS.map((q) => (
            <QuadrantPanel
              key={q.id}
              quadrant={q}
              tasks={getQuadrantTasks(q)}
              activeId={activeId}
            />
          ))}
        </div>
      </div>

      <DragOverlay>{activeTask && <TaskOverlayCard task={activeTask} />}</DragOverlay>
    </DndContext>
  );
}
