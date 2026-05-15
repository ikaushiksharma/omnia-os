"use client";

import { useQueries, useQuery } from "@tanstack/react-query";
import { tasksApi } from "@repo/api-client";
import { ProductivityCalendar } from "@/components/productivity/calendar";
import { CalendarDays } from "lucide-react";

export default function CalendarPage() {
  // 1. Fetch all project summaries
  const { data: summaries = [], isLoading: summariesLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => tasksApi.listProjects(),
    staleTime: 60_000,
  });

  // 2. Fetch full project data (with columns + tasks) for each project
  const projectQueries = useQueries({
    queries: summaries.map((s) => ({
      queryKey: ["project", s.id],
      queryFn: () => tasksApi.getProject(s.id),
      staleTime: 30_000,
    })),
  });

  const isLoading = summariesLoading || projectQueries.some((q) => q.isLoading);
  const projects = projectQueries.map((q) => q.data).filter(Boolean) as Awaited<
    ReturnType<typeof tasksApi.getProject>
  >[];

  if (isLoading && projects.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <CalendarDays className="h-8 w-8 opacity-30 animate-pulse" />
          <p className="text-sm">Loading calendar…</p>
        </div>
      </div>
    );
  }

  return <ProductivityCalendar projects={projects} />;
}
