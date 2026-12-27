import { Injectable } from '@nestjs/common'
import { addDaysKey, type DayKey, diffDaysKey, isDayKey } from '@repo/core'
import type { Prisma } from '../../generated/prisma/client'
import { PrismaService } from '../prisma/prisma.service'
import { resolveTimeZone, todayFor } from '../utils/dates'

/**
 * The one place the API decides what "today" is for a user.
 *
 * The browser always knows the user's wall-clock date better than the server does (the stored
 * zone can be stale after travel), so a client-supplied date is trusted when it is within a day
 * of the server's view — which covers every real offset — and ignored otherwise.
 */
@Injectable()
export class ClockService {
  constructor(private readonly prisma: PrismaService) {}

  /** Overridable in tests. */
  now(): Date {
    return new Date()
  }

  async timezoneOf(userId: string, db: Prisma.TransactionClient = this.prisma): Promise<string> {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { timezone: true }
    })
    return resolveTimeZone(user?.timezone)
  }

  async todayOf(userId: string, db?: Prisma.TransactionClient): Promise<DayKey> {
    return todayFor(await this.timezoneOf(userId, db), this.now())
  }

  async resolveToday(userId: string, clientDate?: string | null): Promise<DayKey> {
    const serverToday = await this.todayOf(userId)
    if (clientDate && isDayKey(clientDate) && Math.abs(diffDaysKey(clientDate, serverToday)) <= 1) {
      return clientDate
    }
    return serverToday
  }

  /** The latest date a user may log against: tomorrow in their zone, to absorb zone drift. */
  async latestLoggableDate(userId: string, db?: Prisma.TransactionClient): Promise<DayKey> {
    return addDaysKey(await this.todayOf(userId, db), 1)
  }
}
