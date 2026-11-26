import 'server-only';

import { cookies } from 'next/headers';

import { isApiError } from '@/lib/api/errors';
import { serverApi } from '@/lib/api/server';
import { SESSION_COOKIE } from '@/lib/api/session-cookie';
import type { MeResponse } from '@/shared';

/**
 * The signed-in user for Server Components (the app layout's session gate).
 * Returns null when there is no valid session. Reads cookies, so call it inside <Suspense>.
 */
export async function getSession(): Promise<MeResponse | null> {
  try {
    return await serverApi<MeResponse>('/auth/me', { cache: 'no-store' });
  } catch (err) {
    if (isApiError(err) && (err.status === 401 || err.status === 403)) return null;
    throw err;
  }
}

/**
 * Whether this browser holds a GymPin session cookie (no backend call): the public site uses it
 * to offer "Dashboard" instead of "Sign in". Optimistic like proxy.ts: an expired session still
 * ends on the sign-in page. Reads cookies, so call it inside <Suspense>.
 */
export async function hasSessionCookie(): Promise<boolean> {
  return (await cookies()).has(SESSION_COOKIE);
}
