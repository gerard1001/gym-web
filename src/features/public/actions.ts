'use server';

import { updateTag } from 'next/cache';
import { cookies } from 'next/headers';

import { SESSION_COOKIE } from '@/lib/api/session-cookie';

import { PUBLIC_CACHE_TAG } from './keys';

/**
 * The public site keeps gyms for a few minutes. After a change to what it shows (a gym stopped,
 * archived or restored; listed or unlisted; its page, posts or events edited) this drops that copy
 * so the change is live at once. Only for signed-in people: for anyone else it does nothing.
 */
export async function refreshPublicSite() {
  if (!(await cookies()).has(SESSION_COOKIE)) return;
  updateTag(PUBLIC_CACHE_TAG);
}
