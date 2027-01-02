/**
 * Encrypts the Google and GitHub tokens saved before `encryptOAuthTokens` was turned on. Better Auth
 * still reads those, but it would leave them as plain text until the user signs in again.
 *
 * Run once, after deploying the API: cd apps/api && bun scripts/encrypt-oauth-tokens.ts
 * Running it again changes nothing.
 */
import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { decryptOAuthToken, setTokenUtil } from 'better-auth/oauth2'
import { auth } from '../src/auth'
import { PrismaClient } from '../src/generated/prisma/client'

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL as string })
})
async function main() {
  const context = await auth.$context

  /** Decrypting a plain token returns it unchanged, so this is safe for both kinds. */
  const encrypt = async (token: string | null) =>
    token && (await setTokenUtil(await decryptOAuthToken(token, context), context))

  const accounts = await prisma.account.findMany({
    where: { OR: [{ accessToken: { not: null } }, { refreshToken: { not: null } }] },
    select: { id: true, accessToken: true, refreshToken: true }
  })
  for (const { id, accessToken, refreshToken } of accounts) {
    await prisma.account.updateMany({
      // Skips a row whose token was refreshed while this was running.
      where: { id, accessToken, refreshToken },
      data: {
        accessToken: await encrypt(accessToken),
        refreshToken: await encrypt(refreshToken)
      }
    })
  }
  console.log(`Encrypted the tokens of ${accounts.length} accounts.`)
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error)
    process.exit(1)
  }
)
