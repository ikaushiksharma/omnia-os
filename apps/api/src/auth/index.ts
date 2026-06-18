import 'dotenv/config'
import { passkey } from '@better-auth/passkey'
import { PrismaPg } from '@prisma/adapter-pg'
import { type Auth, betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { magicLink } from 'better-auth/plugins'
import { Resend } from 'resend'
import { PrismaClient } from '../generated/prisma/client'

const FROM_EMAIL = process.env.AUTH_EMAIL_FROM ?? 'noreply@omniaos.com'

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null
const isProduction = process.env.NODE_ENV === 'production' && process.env.HTTPS_ENABLED === 'true'
async function sendEmail(to: string, subject: string, html: string) {
  if (!resend) {
    console.warn('[auth] RESEND_API_KEY not set — email not sent:', { to, subject })
    return
  }
  await resend.emails.send({ from: FROM_EMAIL, to, subject, html })
}

const connectionString = process.env.DATABASE_URL as string
const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

export const auth: Auth = betterAuth({
  baseURL: process.env.WEB_URL ?? 'http://localhost:8000',
  secret: process.env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, {
    provider: 'postgresql'
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail(
        user.email,
        'Reset your password',
        `<p>Hi,</p><p>Click <a href="${url}">here</a> to reset your password. This link expires in 1 hour.</p><p>If you didn't request this, you can ignore this email.</p>`
      )
    }
  },
  emailVerification: {
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmail(
        user.email,
        'Verify your email address',
        `<p>Hi ${user.name ?? ''},</p><p>Click <a href="${url}">here</a> to verify your email address.</p><p>If you didn't create an account, you can ignore this email.</p>`
      )
    }
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      // Gmail scopes for email integration
      scope: [
        'openid',
        'email',
        'profile',
        'https://www.googleapis.com/auth/gmail.modify',
        'https://www.googleapis.com/auth/gmail.send'
      ],
      accessType: 'offline'
    },
    github: {
      clientId: process.env.GITHUB_CLIENT_ID as string,
      clientSecret: process.env.GITHUB_CLIENT_SECRET as string
    }
  },
  plugins: [
    passkey({
      rpID: process.env.PASSKEY_RP_ID ?? 'localhost',
      rpName: 'Omnia OS',
      origin: process.env.WEB_URL ?? 'http://localhost:8000'
    }),
    magicLink({
      sendMagicLink: async ({ email, url }) => {
        await sendEmail(
          email,
          'Your sign-in link for Omnia OS',
          `<p>Click <a href="${url}">here</a> to sign in. This link expires in 5 minutes.</p><p>If you didn't request this, you can ignore this email.</p>`
        )
      }
    })
  ],
  trustedOrigins: [
    // process.env.WEB_URL ?? "http://localhost:3000",
    process.env.WEB_URL ?? 'http://localhost:8000'
  ],
  advanced: {
    // All auth traffic goes through the Next.js rewrite proxy on the same origin,
    // so SameSite=Lax is sufficient everywhere. Only enforce Secure in production.
    useSecureCookies: isProduction,
    defaultCookieAttributes: {
      sameSite: 'lax',
      secure: isProduction
    }
  }
}) as unknown as Auth

export type Session = typeof auth.$Infer.Session
