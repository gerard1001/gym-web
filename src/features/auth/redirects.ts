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
export function homeFor(session: { tenantId: string | null; isPlatformAdmin?: boolean }): Route {
  if (session.tenantId) return '/dashboard';
  return session.isPlatformAdmin ? '/admin/billing' : '/select-gym';
}

/** Pages that work without a gym; the gym app itself needs one (its layout sends you to /select-gym). */
const GYMLESS = ['/admin', '/select-gym'];

/**
 * After sign-in: `next` if this session can open it, else its home. Without a gym (several gyms,
 * or a platform admin), a gym page in `next` would only bounce through /select-gym.
 */
export function afterSignIn(
  next: string | null | undefined,
  session: { tenantId: string | null; isPlatformAdmin?: boolean },
): Route {
  const home = homeFor(session);
  const target = safeNext(next, home);
  if (session.tenantId) return target;
  return GYMLESS.some((p) => target === p || target.startsWith(`${p}/`)) ? target : home;
}
