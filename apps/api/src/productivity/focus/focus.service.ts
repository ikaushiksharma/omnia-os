import { Injectable, NotFoundException } from '@nestjs/common'
import { endOfDay, format, startOfDay } from 'date-fns'
import { PrismaService } from '../../common/prisma/prisma.service'

export type SessionType = 'work' | 'short_break' | 'long_break'

@Injectable()
export class FocusService {
  constructor(private readonly prisma: PrismaService) {}

  async startSession(userId: string, sessionType: SessionType = 'work', taskId?: string) {
    if (taskId) {
      const task = await this.prisma.task.findFirst({
        where: { id: taskId, userId },
        select: { id: true }
      })
      if (!task) throw new NotFoundException('Task not found')
    }
    return this.prisma.focusSession.create({
      data: {
        userId,
        sessionType,
        taskId: taskId ?? null,
        startedAt: new Date()
      }
    })
  }

  async endSession(userId: string, sessionId: string) {
    const session = await this.prisma.focusSession.findFirst({
      where: { id: sessionId, userId }
    })
    if (!session) throw new NotFoundException('Focus session not found')

    const endedAt = new Date()
    const durationSeconds = Math.round((endedAt.getTime() - session.startedAt.getTime()) / 1000)

    return this.prisma.focusSession.update({
      where: { id: sessionId },
      data: { endedAt, durationSeconds }
    })
  }

  async getHistory(userId: string, limit = 20) {
    return this.prisma.focusSession.findMany({
      where: { userId },
      orderBy: { startedAt: 'desc' },
      take: limit
    })
  }

  async getDailyStats(userId: string) {
    const now = new Date()
    const sessions = await this.prisma.focusSession.findMany({
      where: {
        userId,
        startedAt: { gte: startOfDay(now), lte: endOfDay(now) },
        sessionType: 'work',
        durationSeconds: { not: null }
      }
    })

    const totalSeconds = sessions.reduce((s, sess) => s + (sess.durationSeconds ?? 0), 0)
    const completedPomodoros = sessions.filter((s) => (s.durationSeconds ?? 0) >= 25 * 60).length

    return {
      date: format(now, 'yyyy-MM-dd'),
      totalFocusSeconds: totalSeconds,
      completedPomodoros,
      sessionCount: sessions.length
    }
  }
}
