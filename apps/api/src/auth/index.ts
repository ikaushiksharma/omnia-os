import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { type Auth, betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { username } from 'better-auth/plugins'
import { Scrypt } from 'oslo/password'
import { PrismaClient } from '../generated/prisma/client'

// Single source of truth for password hashing — Better Auth's own algorithm (Scrypt via oslo).
// Shared with user.service.ts so both paths use identical hashing.
const scrypt = new Scrypt()
export const hashPassword = (password: string) => scrypt.hash(password)
export const verifyPassword = (hash: string, password: string) => scrypt.verify(hash, password)

const isProduction = process.env.NODE_ENV === 'production' && process.env.HTTPS_ENABLED === 'true'

const connectionString = process.env.DATABASE_URL as string
const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

/** Derive a base username from the user's display name */
function deriveUsernameBase(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 12) || 'user'
  )
}

export const auth: Auth = betterAuth({
  baseURL: process.env.WEB_URL ?? 'http://localhost:8000',
  secret: process.env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, {
    provider: 'postgresql'
  }),
  // These tokens can read and send the user's mail.
  account: { encryptOAuthTokens: true },
  emailAndPassword: {
    enabled: true,
    // Without this, anyone could register someone else's address, as it is never verified.
    disableSignUp: true,
    // Signup is social-only; this keeps password-based login working without
    // requiring email verification on the credential account.
    requireEmailVerification: false
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      scope: [
        'openid',
        'email',
        'profile',
        // Gmail scopes
        'https://www.googleapis.com/auth/gmail.modify',
        'https://www.googleapis.com/auth/gmail.send',

        // Calendar & Events scopes
        'https://www.googleapis.com/auth/calendar',
        'https://www.googleapis.com/auth/calendar.events'
      ],
      accessType: 'offline'
    },
    github: {
      clientId: process.env.GITHUB_CLIENT_ID as string,
      clientSecret: process.env.GITHUB_CLIENT_SECRET as string
    }
  },
  plugins: [
    username({
      minUsernameLength: 3,
      maxUsernameLength: 30
    })
  ],
  databaseHooks: {
    user: {
      create: {
        // Auto-assign a unique username when a new user is created via social signup
        after: async (user) => {
          if (user.username) return
          const base = deriveUsernameBase(user.name ?? '')
          for (let i = 0; i < 5; i++) {
            const suffix = Math.random().toString(36).substring(2, 7)
            const candidate = `${base}_${suffix}`
            try {
              await prisma.user.update({
                where: { id: user.id },
                data: { username: candidate }
              })
              break
            } catch {
              // unique constraint violation — retry with a different suffix
            }
          }
        }
      }
    }
  },
  trustedOrigins: [process.env.WEB_URL ?? 'http://localhost:8000'],
  advanced: {
    useSecureCookies: isProduction,
    defaultCookieAttributes: {
      sameSite: 'lax',
      secure: isProduction
    }
  }
}) as unknown as Auth

export type Session = typeof auth.$Infer.Session
