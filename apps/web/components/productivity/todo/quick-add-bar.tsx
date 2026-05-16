"use client";

import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { tasksApi } from "@repo/api-client";
import { Plus, Loader2 } from "lucide-react";
import { cn } from "@repo/ui/lib/utils";

interface QuickAddBarProps {
  /** When true, the created task is also committed to My Day (default: true) */
  commitToMyDay?: boolean;
  placeholder?: string;
  onCreated?: () => void;
  className?: string;
}

export function QuickAddBar({
  commitToMyDay = true,
  placeholder = "Add a task…",
  onCreated,
  className,
}: QuickAddBarProps) {
  const qc = useQueryClient();
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const create = useMutation({
    mutationFn: (title: string) => tasksApi.createQuickTask({ title }),
    onSuccess: () => {
      setValue("");
      // Refresh My Day and Inbox lists
      qc.invalidateQueries({ queryKey: ["my-day"] });
      qc.invalidateQueries({ queryKey: ["inbox-tasks"] });
      qc.invalidateQueries({ queryKey: ["eisenhower"] });
      onCreated?.();
    },
  });

  function submit() {
    const title = value.trim();
    if (!title || create.isPending) return;
    create.mutate(title);
  }

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-xl border bg-card/60 px-3 py-2.5 transition-all",
        focused
          ? "border-primary/40 shadow-sm shadow-primary/10"
          : "border-border/40 hover:border-border/70",
        className,
      )}
    >
      {create.isPending ? (
        <Loader2 className="h-4 w-4 shrink-0 text-muted-foreground animate-spin" />
      ) : (
        <Plus
          className={cn(
            "h-4 w-4 shrink-0 transition-colors",
            focused ? "text-primary" : "text-muted-foreground",
          )}
        />
      )}
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit();
          if (e.key === "Escape") {
            setValue("");
            inputRef.current?.blur();
          }
        }}
        placeholder={placeholder}
        disabled={create.isPending}
        className="flex-1 bg-transparent text-sm placeholder:text-muted-foreground/60 focus:outline-none disabled:opacity-50"
      />
      {value.trim() && (
        <kbd className="hidden sm:inline-flex h-5 items-center rounded border border-border/50 bg-muted/50 px-1.5 text-[10px] font-mono text-muted-foreground">
          ↵
        </kbd>
      )}
    </div>
  );
}
