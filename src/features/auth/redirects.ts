import type { Route } from 'next';

/**
 * Only same-site paths are allowed after sign-in, so `?next=https://evil.example` can't be
 * used to bounce a freshly signed-in user to another site.
 */
export function safeNext(next: string | null | undefined, fallback: Route = '/dashboard'): Route {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback;
  return next as Route;
}

/** Where a session goes after signing in, when no `next` was requested. */
export function homeFor(session: { tenantId: string | null }): Route {
  return session.tenantId ? '/dashboard' : '/select-gym';
}
