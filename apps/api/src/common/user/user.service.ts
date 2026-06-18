import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common'
import { randomUUID } from 'crypto'
import { hashPassword, verifyPassword } from '../../auth'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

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

    console.log('found', account)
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
