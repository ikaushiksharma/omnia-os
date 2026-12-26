import { getSessionCookie } from 'better-auth/cookies'
import { type NextRequest, NextResponse } from 'next/server'

const AUTH_PATHS = [
  '/auth/sign-in',
  '/auth/sign-up',
  '/auth/forgot-password',
  '/auth/verify-email',
  '/privacy-policy',
  '/terms-of-service'
]

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Let NestJS authenticate API requests and return HTTP errors to API clients.
  if (pathname === '/api' || pathname.startsWith('/api/')) {
    return NextResponse.next()
  }

  // Pass through public pages.
  if (AUTH_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next()
  }

  // Only looks for the cookie. Asking the API here would hold up every page change by a round trip,
  // and the API checks the session itself on each request: a 401 sends the browser to sign in.
  if (!getSessionCookie(request)) {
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
