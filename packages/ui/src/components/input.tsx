import * as React from "react";

import { cn } from "@repo/ui/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-lg border-b border-glass-border bg-white/5 dark:bg-white/5 px-3 py-2 text-base text-foreground transition-all duration-300 outline-none",
        "backdrop-blur-xs focus:backdrop-blur-md",
        "placeholder:text-muted-foreground",
        "focus-visible:border-primary focus-visible:ring-0",
        "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        "aria-invalid:border-destructive aria-invalid:ring-destructive/20",
        "file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
        "md:text-sm",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
