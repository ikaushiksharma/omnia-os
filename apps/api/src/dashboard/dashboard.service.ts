import { Injectable } from "@nestjs/common";
import { PrismaService } from "../common/prisma/prisma.service";

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboardData(userId: string) {
    const [notesCount, tasks, projects, watchlistCount] = await Promise.all([
      this.prisma.note.count({ where: { userId } }),
      this.prisma.task.findMany({ where: { userId } }),
      this.prisma.project.findMany({
        where: { userId },
        include: { _count: { select: { tasks: true } } },
      }),
      this.prisma.watchlistItem.count({ where: { userId } }),
    ]);

    const completedTasks = tasks.filter((t) => t.completedAt !== null);
    const openTasks = tasks.filter((t) => t.completedAt === null);
    const urgentTasks = openTasks.filter((t) => t.isUrgent);
    const overdueTasks = openTasks.filter((t) => t.dueDate && new Date(t.dueDate) < new Date());

    const priorityCounts = (["urgent", "high", "medium", "low"] as const).map((p) => ({
      priority: p,
      count: openTasks.filter((t) => t.priority === p).length,
    }));

    return {
      stats: {
        notesCount,
        openTasksCount: openTasks.length,
        completedTasksCount: completedTasks.length,
        projectsCount: projects.length,
        totalProjectTasks: projects.reduce((s, p) => s + p._count.tasks, 0),
        watchlistCount,
      },
      tasks: {
        total: tasks.length,
        open: openTasks.length,
        completed: completedTasks.length,
        urgent: urgentTasks.length,
        overdue: overdueTasks.length,
        priorityBreakdown: priorityCounts,
      },
      projects: projects.map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        tasksCount: p._count.tasks,
      })),
    };
  }
}
