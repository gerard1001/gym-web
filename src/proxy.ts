import { type NextRequest, NextResponse } from 'next/server';

import { SESSION_COOKIE } from '@/lib/api/session-cookie';

/**
 * Optimistic auth check for the gym app: no session cookie means straight to sign-in,
 * without rendering anything. The real check (is the session still valid? which gym?) is
 * the session gate in app/(app)/layout.tsx; the backend enforces permissions on every call.
 *
 * Also passes the requested path to Server Components (x-pathname), so the session gate can
 * send an expired session back here after signing in.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (!request.cookies.has(SESSION_COOKIE)) {
    const url = request.nextUrl.clone();
    url.pathname = '/sign-in';
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  const headers = new Headers(request.headers);
  headers.set('x-pathname', pathname + search);
  return NextResponse.next({ request: { headers } });
}

// Every route under app/(app). Keep in sync when adding top-level app routes.
export const config = {
  matcher: [
    '/dashboard/:path*',
    '/onboarding/:path*',
    '/account/:path*',
    '/members/:path*',
    '/payments/:path*',
    '/plans/:path*',
    '/staff/:path*',
    '/branches/:path*',
    '/settings/:path*',
    '/discounts/:path*',
    '/audit/:path*',
    '/groups/:path*',
    '/attendance/:path*',
    '/classes/:path*',
    '/expenses/:path*',
    '/equipment/:path*',
    '/tasks/:path*',
    '/messages/:path*',
    '/invoices/:path*',
    '/reports/:path*',
    '/admin/:path*',
    '/page/:path*',
  ],
};
