import { NextRequest, NextResponse } from 'next/server'

const AUTH_PATHS = [
  '/auth/sign-in',
  '/auth/sign-up',
  '/auth/forgot-password',
  '/auth/verify-email',
  '/privacy-policy',
  '/terms-of-service'
]

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Let NestJS authenticate API requests and return HTTP errors to API clients.
  if (pathname === '/api' || pathname.startsWith('/api/')) {
    return NextResponse.next()
  }

  // Pass through public pages.
  if (AUTH_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next()
  }

  // Verify session against the NestJS API directly (middleware runs server-side,
  // so it cannot use relative URLs or go through the Next.js rewrite).
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3000'

  let hasSession = false
  try {
    const res = await fetch(`${apiBase}/api/auth/get-session`, {
      headers: { cookie: request.headers.get('cookie') ?? '' },
      // Avoid caching the session check
      cache: 'no-store'
    })
    const data = (await res.json()) as { user?: unknown } | null
    hasSession = !!data?.user
  } catch {
    // If the API is unreachable (e.g. during build), allow the request through
    // to avoid breaking SSG/ISR. The client will handle the redirect.
    hasSession = true
  }

  if (!hasSession) {
    const signInUrl = new URL('/auth/sign-in', request.url)
    signInUrl.searchParams.set('callbackURL', pathname)
    return NextResponse.redirect(signInUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all routes except:
     * - _next/static  (static files)
     * - _next/image   (image optimisation)
     * - favicon.ico
     * - public folder assets (png, jpg, svg, etc.)
     */
    '/privacy-policy',
    '/terms-of-service',
    '/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|css|js)$).*)'
  ]
}
