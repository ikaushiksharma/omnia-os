import { NotFoundException } from '@nestjs/common'
import { google } from 'googleapis'
import type { PrismaService } from '../common/prisma/prisma.service'
import { auth } from '.'

/**
 * A Google client signed in as the user. Better Auth keeps the tokens encrypted, and refreshes an
 * expired one before handing it over, so they are never read from the account table directly.
 */
export async function googleClientFor(prisma: PrismaService, userId: string, feature: string) {
  const account = await prisma.account.findFirst({
    where: { userId, providerId: 'google', accessToken: { not: null } },
    select: { id: true }
  })
  if (!account) {
    throw new NotFoundException(
      `Google account not linked. Sign in with Google to enable ${feature}.`
    )
  }

  const { accessToken } = await auth.api.getAccessToken({
    body: { accountId: account.id, userId }
  })
  const client = new google.auth.OAuth2()
  client.setCredentials({ access_token: accessToken })
  return client
}
