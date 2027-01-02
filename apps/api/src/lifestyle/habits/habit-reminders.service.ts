import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { localHourFor, todayFor } from '../../common/utils/dates'
import { Prisma } from '../../generated/prisma/client'
import type { HabitReminderDto } from './habits.types'

type Db = PrismaService | Prisma.TransactionClient

export interface RemindersResponse {
  /** The daily "N habits left today" nudge. */
  summary: HabitReminderDto | null
  habits: (HabitReminderDto & { habitId: string })[]
}

/** The cron fires on the hour, so reminders are stored to the hour. */
export function normalizeReminderTime(time: string): string {
  return `${time.slice(0, 2)}:00`
}

@Injectable()
export class HabitRemindersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string): Promise<RemindersResponse> {
    const rows = await this.prisma.notificationSettings.findMany({
      where: { userId, OR: [{ habitId: null }, { habit: { archivedAt: null } }] }
    })
    const summary = rows.find((r) => r.habitId === null)
    return {
      summary: summary
        ? { reminderTime: summary.reminderTime, isEnabled: summary.isEnabled }
        : null,
      habits: rows
        .filter((r): r is typeof r & { habitId: string } => r.habitId !== null)
        .map((r) => ({ habitId: r.habitId, reminderTime: r.reminderTime, isEnabled: r.isEnabled }))
    }
  }

  async upsert(
    userId: string,
    habitId: string | null,
    input: HabitReminderDto,
    db: Db = this.prisma
  ): Promise<HabitReminderDto> {
    const reminderTime = normalizeReminderTime(input.reminderTime)
    const user = await db.user.findUnique({ where: { id: userId }, select: { timezone: true } })
    const data = {
      reminderTime,
      isEnabled: input.isEnabled,
      // A time that has already passed starts tomorrow. Otherwise the next run would send it late.
      lastSentOn: localHourFor(user?.timezone) >= reminderTime ? todayFor(user?.timezone) : null
    }
    if (habitId) {
      const owned = await db.habit.findFirst({
        where: { id: habitId, userId },
        select: { id: true }
      })
      if (!owned) throw new NotFoundException('Habit not found')
      const row = await db.notificationSettings.upsert({
        where: { userId_habitId: { userId, habitId } },
        create: { userId, habitId, ...data },
        update: data
      })
      return { reminderTime: row.reminderTime, isEnabled: row.isEnabled }
    }
    // The summary row has a NULL habitId, which a compound unique cannot address; a partial
    // unique index in the migration guarantees there is at most one.
    const existing = await db.notificationSettings.findFirst({ where: { userId, habitId: null } })
    const row = existing
      ? await db.notificationSettings.update({
          where: { id: existing.id },
          data
        })
      : await db.notificationSettings.create({ data: { userId, habitId: null, ...data } })
    return { reminderTime: row.reminderTime, isEnabled: row.isEnabled }
  }

  async remove(userId: string, habitId: string, db: Db = this.prisma): Promise<void> {
    await db.notificationSettings.deleteMany({ where: { userId, habitId } })
  }
}
