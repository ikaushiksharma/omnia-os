"use client";

import { useState } from "react";
import type { RecurrenceRule } from "@repo/api-client";
import { RotateCcw, X } from "lucide-react";
import { cn } from "@repo/ui/lib/utils";

const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const PRESET_LABELS: Record<string, string> = {
  none: "Does not repeat",
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
};

interface RecurrencePickerProps {
  value: RecurrenceRule | null;
  onChange: (rule: RecurrenceRule | null) => void;
}

export function RecurrencePicker({ value, onChange }: RecurrencePickerProps) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<RecurrenceRule["type"]>(value?.type ?? "daily");
  const [interval, setInterval] = useState(value?.interval ?? 1);
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(value?.daysOfWeek ?? []);
  const [dayOfMonth, setDayOfMonth] = useState(value?.dayOfMonth ?? 1);

  function buildRule(): RecurrenceRule {
    return {
      type,
      interval,
      ...(type === "weekly" && daysOfWeek.length > 0 && { daysOfWeek }),
      ...(type === "monthly" && { dayOfMonth }),
    };
  }

  function handleSave() {
    onChange(buildRule());
    setOpen(false);
  }

  function handleClear() {
    onChange(null);
    setOpen(false);
  }

  function toggleDay(day: number) {
    setDaysOfWeek((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort(),
    );
  }

  const label = value ? describeRule(value) : PRESET_LABELS.none;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex items-center gap-1.5 text-xs rounded-md border px-2 py-1 transition-colors",
          value
            ? "border-primary/40 bg-primary/10 text-primary"
            : "border-border/40 bg-transparent text-muted-foreground hover:text-foreground hover:border-border/70",
        )}
      >
        <RotateCcw className="h-3 w-3" />
        {label}
        {value && (
          <X
            className="h-2.5 w-2.5 ml-0.5 hover:text-destructive"
            onClick={(e) => {
              e.stopPropagation();
              handleClear();
            }}
          />
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full mt-1 z-40 w-64 rounded-xl border border-border/50 bg-popover shadow-xl p-4 space-y-4">
            {/* Type selector */}
            <div className="space-y-1">
              <p className="text-[11px] font-medium text-muted-foreground">Repeat</p>
              <div className="grid grid-cols-3 gap-1">
                {(["daily", "weekly", "monthly"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className={cn(
                      "rounded-md py-1 text-xs font-medium border transition-colors capitalize",
                      type === t
                        ? "border-primary/50 bg-primary/10 text-primary"
                        : "border-border/40 text-muted-foreground hover:border-border/70",
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Interval */}
            <div className="flex items-center gap-2">
              <p className="text-[11px] font-medium text-muted-foreground shrink-0">Every</p>
              <input
                type="number"
                min={1}
                max={99}
                value={interval}
                onChange={(e) => setInterval(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-14 rounded-md border border-border/50 bg-muted/30 px-2 py-1 text-xs text-center focus:outline-none focus:ring-1 focus:ring-primary/50"
              />
              <p className="text-[11px] text-muted-foreground">
                {type === "daily" ? "day(s)" : type === "weekly" ? "week(s)" : "month(s)"}
              </p>
            </div>

            {/* Weekly day picker */}
            {type === "weekly" && (
              <div className="space-y-1">
                <p className="text-[11px] font-medium text-muted-foreground">On days</p>
                <div className="flex gap-1">
                  {DAYS.map((d, i) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleDay(i)}
                      className={cn(
                        "h-7 w-7 rounded-full text-[11px] font-medium border transition-colors",
                        daysOfWeek.includes(i)
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border/40 text-muted-foreground hover:border-border/70",
                      )}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Monthly day picker */}
            {type === "monthly" && (
              <div className="flex items-center gap-2">
                <p className="text-[11px] font-medium text-muted-foreground shrink-0">On the</p>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={dayOfMonth}
                  onChange={(e) =>
                    setDayOfMonth(Math.max(1, Math.min(31, parseInt(e.target.value) || 1)))
                  }
                  className="w-14 rounded-md border border-border/50 bg-muted/30 px-2 py-1 text-xs text-center focus:outline-none focus:ring-1 focus:ring-primary/50"
                />
                <p className="text-[11px] text-muted-foreground">of each month</p>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-2 pt-1 border-t border-border/30">
              <button
                type="button"
                onClick={handleClear}
                className="flex-1 rounded-md border border-border/40 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:border-border/70 transition-colors"
              >
                Remove
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="flex-1 rounded-md bg-primary/10 border border-primary/30 text-primary py-1.5 text-xs font-medium hover:bg-primary/20 transition-colors"
              >
                Save
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function describeRule(rule: RecurrenceRule): string {
  const { type, interval, daysOfWeek } = rule;
  const every = interval === 1 ? "" : `every ${interval} `;
  if (type === "daily") return interval === 1 ? "Daily" : `Every ${interval} days`;
  if (type === "weekly") {
    if (!daysOfWeek?.length) return interval === 1 ? "Weekly" : `Every ${interval} weeks`;
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const days = daysOfWeek.map((d: number) => dayNames[d]).join(", ");
    return `${every}week on ${days}`;
  }
  if (type === "monthly") {
    const day = rule.dayOfMonth;
    return `${every}month${day ? ` on the ${day}${ordinal(day)}` : "ly"}`;
  }
  return "Recurring";
}

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"] as const;
  const v = n % 100;
  const byTens = s[(((v - 20) % 10) + 4) % 4];
  const byOnes = s[v];
  return byTens ?? byOnes ?? "th";
}
