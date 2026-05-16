"use client";

import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { tasksApi, type Task, type UpdateTaskInput } from "@repo/api-client";
import { X, Flag, CalendarDays, Tag, AlignLeft, FileText, Check, Loader2 } from "lucide-react";
import { cn } from "@repo/ui/lib/utils";

// ── Constants ─────────────────────────────────────────────────────────────────

const PRIORITY_OPTIONS = [
  { value: "urgent", label: "Urgent", color: "text-red-500" },
  { value: "high", label: "High", color: "text-orange-400" },
  { value: "medium", label: "Medium", color: "text-yellow-400" },
  { value: "low", label: "Low", color: "text-green-400" },
] as const;

// ── Auto-save textarea ────────────────────────────────────────────────────────

function AutoSaveTextarea({
  label,
  value,
  placeholder,
  rows,
  onSave,
  icon: Icon,
}: {
  label: string;
  value: string;
  placeholder: string;
  rows?: number;
  onSave: (v: string) => Promise<unknown>;
  icon?: React.ElementType;
}) {
  const [local, setLocal] = useState(value);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setLocal(value);
  }, [value]);

  async function handleBlur() {
    if (local === value) return;
    setSaving(true);
    try {
      await onSave(local);
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {Icon && <Icon className="h-3.5 w-3.5" />}
        <span>{label}</span>
        {saving && <Loader2 className="h-3 w-3 animate-spin ml-auto" />}
        {saved && !saving && <Check className="h-3 w-3 text-green-500 ml-auto" />}
      </div>
      <textarea
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        onBlur={handleBlur}
        placeholder={placeholder}
        rows={rows ?? 3}
        className="w-full resize-none rounded-lg border border-border/40 bg-muted/20 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary/50 placeholder:text-muted-foreground/50 transition-colors"
      />
    </div>
  );
}

// ── Label input ───────────────────────────────────────────────────────────────

function LabelInput({
  labels,
  onUpdate,
}: {
  labels: string[];
  onUpdate: (labels: string[]) => void;
}) {
  const [input, setInput] = useState("");

  function add() {
    const v = input.trim();
    if (v && !labels.includes(v)) {
      onUpdate([...labels, v]);
    }
    setInput("");
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <Tag className="h-3.5 w-3.5" />
        <span>Labels</span>
      </div>
      <div className="flex flex-wrap gap-1.5 min-h-7 rounded-lg border border-border/40 bg-muted/20 px-3 py-2">
        {labels.map((l) => (
          <span
            key={l}
            className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary/80 border border-primary/20 px-2 py-0.5 text-[11px] font-medium"
          >
            {l}
            <button
              type="button"
              onClick={() => onUpdate(labels.filter((x) => x !== l))}
              className="hover:text-destructive transition-colors"
            >
              <X className="h-2.5 w-2.5" />
            </button>
          </span>
        ))}
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add();
            }
          }}
          onBlur={add}
          placeholder={labels.length ? "+ add label" : "Type label, press Enter"}
          className="flex-1 min-w-[120px] bg-transparent text-[11px] placeholder:text-muted-foreground/50 focus:outline-none"
        />
      </div>
    </div>
  );
}

// ── TaskEditSheet ─────────────────────────────────────────────────────────────

export function TaskEditSheet({
  task: initialTask,
  onClose,
  onUpdated,
}: {
  task: Task;
  onClose: () => void;
  onUpdated?: (task: Task) => void;
}) {
  const qc = useQueryClient();
  const [task, setTask] = useState(initialTask);
  const [titleValue, setTitleValue] = useState(initialTask.title);
  const [titleSaving, setTitleSaving] = useState(false);
  const [titleSaved, setTitleSaved] = useState(false);

  // Close on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const updateMutation = useMutation({
    mutationFn: (data: UpdateTaskInput) => tasksApi.updateTask(task.projectId, task.id, data),
    onSuccess: (updated) => {
      setTask(updated);
      onUpdated?.(updated);
      qc.invalidateQueries({ queryKey: ["my-day"] });
      qc.invalidateQueries({ queryKey: ["inbox-tasks"] });
      qc.invalidateQueries({ queryKey: ["eisenhower"] });
      qc.invalidateQueries({ queryKey: ["project", task.projectId] });
    },
  });

  async function saveTitle() {
    const v = titleValue.trim();
    if (!v || v === task.title) return;
    setTitleSaving(true);
    try {
      await updateMutation.mutateAsync({ title: v });
      setTitleSaved(true);
      setTimeout(() => setTitleSaved(false), 1500);
    } finally {
      setTitleSaving(false);
    }
  }

  const update = (data: UpdateTaskInput) => updateMutation.mutateAsync(data);

  return (
    <>
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
      />

      {/* Sheet */}
      <div className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md flex flex-col bg-background border-l border-border/50 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/30 shrink-0">
          <h2 className="text-sm font-semibold text-foreground">Edit Task</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* Title */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <span>Title</span>
              {titleSaving && <Loader2 className="h-3 w-3 animate-spin ml-auto" />}
              {titleSaved && !titleSaving && <Check className="h-3 w-3 text-green-500 ml-auto" />}
            </div>
            <input
              value={titleValue}
              onChange={(e) => setTitleValue(e.target.value)}
              onBlur={saveTitle}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveTitle();
              }}
              className="w-full rounded-lg border border-border/40 bg-muted/20 px-3 py-2 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-primary/50 transition-colors"
            />
          </div>

          {/* Priority & Due Date row */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="edit-priority"
                className="text-xs font-medium text-muted-foreground flex items-center gap-1"
              >
                <Flag className="h-3 w-3" /> Priority
              </label>
              <select
                id="edit-priority"
                value={task.priority}
                onChange={(e) => update({ priority: e.target.value })}
                className="w-full rounded-lg border border-border/40 bg-muted/20 px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary/50"
              >
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="edit-due-date"
                className="text-xs font-medium text-muted-foreground flex items-center gap-1"
              >
                <CalendarDays className="h-3 w-3" /> Due date
              </label>
              <input
                id="edit-due-date"
                type="date"
                value={task.dueDate ? task.dueDate.slice(0, 10) : ""}
                onChange={(e) => update({ dueDate: e.target.value || null })}
                className="w-full rounded-lg border border-border/40 bg-muted/20 px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary/50"
              />
            </div>
          </div>

          {/* Labels */}
          <LabelInput labels={task.labels} onUpdate={(labels) => update({ labels })} />

          {/* Description */}
          <AutoSaveTextarea
            label="Description"
            value={task.description ?? ""}
            placeholder="Add a description…"
            rows={3}
            onSave={(v) => update({ description: v || null })}
            icon={AlignLeft}
          />

          {/* Notes */}
          <AutoSaveTextarea
            label="Notes"
            value={task.notes ?? ""}
            placeholder="Add notes…"
            rows={4}
            onSave={(v) => update({ notes: v || null })}
            icon={FileText}
          />

          {/* Priority indicator */}
          <div className="flex items-center gap-2 pt-1">
            {PRIORITY_OPTIONS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => update({ priority: p.value })}
                className={cn(
                  "flex-1 py-1.5 rounded-lg text-xs font-medium border transition-all",
                  task.priority === p.value
                    ? cn(p.color, "border-current bg-current/10")
                    : "border-border/40 text-muted-foreground hover:border-border/70",
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
