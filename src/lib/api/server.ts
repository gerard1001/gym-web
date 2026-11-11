import 'server-only';

import { cookies, headers as requestHeaders } from 'next/headers';

import { env } from '@/lib/env';

import { type Query, qs } from './client';
import { ApiError } from './errors';
import { SESSION_COOKIE } from './session-cookie';

/**
 * Server Components / Server Actions → backend, as the signed-in visitor.
 *
 * - Forwards only the session cookie, not every cookie the browser sent.
 * - Forwards the visitor's IP: otherwise the backend sees every request coming from this
 *   server and its per-IP rate limit (300/min) would be shared by all users.
 * - Reading cookies makes the caller dynamic: render it inside <Suspense> so the rest of
 *   the page can still be prerendered (Cache Components).
 *
 * Called from feature data modules (`src/features/<name>/server.ts`), never from components.
 */
export async function serverApi<T>(
  path: string,
  { query, headers, ...init }: RequestInit & { query?: Query } = {},
): Promise<T> {
  const [jar, incoming] = await Promise.all([cookies(), requestHeaders()]);
  const session = jar.get(SESSION_COOKIE)?.value;
  const forwardedFor = incoming.get('x-forwarded-for');

  const res = await fetch(`${env.API_URL}/api${path}${qs(query)}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      'X-Requested-With': 'fetch',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(session ? { Cookie: `${SESSION_COOKIE}=${session}` } : {}),
      ...(forwardedFor ? { 'X-Forwarded-For': forwardedFor } : {}),
      ...headers,
    },
  }).catch(() => {
    throw ApiError.network();
  });
  if (!res.ok) throw await ApiError.fromResponse(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/**
 * Public, cookie-less GET (gym directory, gym pages). Safe to call from a `'use cache'`
 * function so the result is part of the static shell. Returns null when the API is down
 * so public pages still render.
 */
export async function publicApi<T>(path: string, query?: Query): Promise<T | null> {
  try {
    const res = await fetch(`${env.API_URL}/api${path}${qs(query)}`, {
      headers: { Accept: 'application/json' },
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}
