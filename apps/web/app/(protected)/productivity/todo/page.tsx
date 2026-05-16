"use client";

import { useState } from "react";
import { Sun, LayoutGrid } from "lucide-react";
import { cn } from "@repo/ui/lib/utils";
import { MyDayView } from "@/components/productivity/todo/my-day-view";
import { EisenhowerMatrix } from "@/components/productivity/todo/eisenhower-matrix";

type Tab = "my-day" | "matrix";

const TABS: { id: Tab; label: string; Icon: React.ElementType }[] = [
  { id: "my-day", label: "My Day", Icon: Sun },
  { id: "matrix", label: "Priority Matrix", Icon: LayoutGrid },
];

export default function TodoPage() {
  const [tab, setTab] = useState<Tab>("my-day");

  return (
    <div className="flex flex-col h-full">
      {/* Tab bar */}
      <div className="flex items-center gap-1 px-4 pt-4 pb-0 border-b border-border/40">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors",
              tab === id
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* View */}
      <div className="flex-1 overflow-y-auto">
        {tab === "my-day" ? <MyDayView /> : <EisenhowerMatrix />}
      </div>
    </div>
  );
}
