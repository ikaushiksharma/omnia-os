import { randomUUID } from 'node:crypto'
import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common'
import { hashPassword, verifyPassword } from '../../auth'
import { PrismaService } from '../prisma/prisma.service'
import type { UpdateProfileDto } from './dto/update-profile.dto'

const PROFILE_SELECT = {
  id: true,
  name: true,
  email: true,
  username: true,
  image: true,
  timezone: true
} as const

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  getProfile(userId: string) {
    return this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: PROFILE_SELECT })
  }

  updateProfile(userId: string, dto: UpdateProfileDto) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { timezone: dto.timezone, name: dto.name },
      select: PROFILE_SELECT
    })
  }

  /** Returns whether the user has a credential (username+password) account */
  async hasPassword(userId: string): Promise<boolean> {
    const account = await this.prisma.account.findFirst({
      where: { userId, providerId: 'credential' }
    })
    return account !== null && account.password !== null
  }

  /**
   * Sets or updates the user's password.
   * - If no credential account exists yet: creates one (no current password required).
   * - If a credential account exists: validates currentPassword before updating.
   */
  async setPassword(userId: string, newPassword: string, currentPassword?: string): Promise<void> {
    const account = await this.prisma.account.findFirst({
      where: { userId, providerId: 'credential' }
    })

    if (account?.password) {
      // Credential account exists — require current password
      if (!currentPassword) {
        throw new BadRequestException('Current password is required to set a new password.')
      }
      const valid = await verifyPassword(account.password, currentPassword)
      if (!valid) {
        throw new UnauthorizedException('Current password is incorrect.')
      }
      const hash = await hashPassword(newPassword)
      await this.prisma.account.update({
        where: { id: account.id },
        data: { password: hash }
      })
    } else if (account) {
      // Account exists but no password yet (edge case)
      const hash = await hashPassword(newPassword)
      await this.prisma.account.update({
        where: { id: account.id },
        data: { password: hash }
      })
    } else {
      // No credential account — create one (social-only user setting password for first time)
      const hash = await hashPassword(newPassword)
      await this.prisma.account.create({
        data: {
          id: randomUUID(),
          accountId: userId,
          providerId: 'credential',
          userId,
          password: hash
        }
      })
    }
  }
}
