import 'server-only';

import { isApiError } from '@/lib/api/errors';
import { serverApi } from '@/lib/api/server';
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
