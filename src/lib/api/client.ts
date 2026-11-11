import { ApiError } from './errors';

/** Response types come from the backend's shared contract (src/shared/responses.ts). */
export type { Paginated } from '@/shared';

export type Query = Record<string, string | number | boolean | null | undefined>;

export function qs(params: Query = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  }
  const str = search.toString();
  return str ? `?${str}` : '';
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  query?: Query;
  /** JSON-serialisable body, or FormData for uploads. */
  body?: unknown;
  /** Sent as `Idempotency-Key`; use `idempotencyKey()` once per user action (payments). */
  idempotencyKey?: string;
}

/**
 * Browser-side API client. Only feature data modules (`src/features/<name>/api.ts`) call it,
 * never components. Requests go to same-origin `/api/*`, proxied to the backend by
 * next.config.ts, so the httpOnly session cookie is sent automatically.
 *
 * - `X-Requested-With` is required by the backend's CSRF guard on every mutation.
 * - Non-2xx answers throw `ApiError` (code, message, fieldErrors), which TanStack Query
 *   surfaces as `error`.
 */
async function request<T>(
  path: string,
  { query, body, headers, idempotencyKey, ...init }: RequestOptions = {},
): Promise<T> {
  const isForm = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`/api${path}${qs(query)}`, {
      ...init,
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        'X-Requested-With': 'fetch',
        ...(body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : {}),
        ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
        ...headers,
      },
      body: isForm ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw ApiError.network();
  }
  if (!res.ok) throw await ApiError.fromResponse(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  get: <T>(path: string, opts?: RequestOptions) => request<T>(path, { ...opts, method: 'GET' }),
  post: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    request<T>(path, { ...opts, method: 'POST', body }),
  patch: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    request<T>(path, { ...opts, method: 'PATCH', body }),
  put: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
    request<T>(path, { ...opts, method: 'PUT', body }),
  delete: <T>(path: string, opts?: RequestOptions) => request<T>(path, { ...opts, method: 'DELETE' }),
  /** Multipart upload; the backend's file field is always named `file`. */
  upload: <T>(path: string, file: File | Blob, opts?: RequestOptions) => {
    const form = new FormData();
    form.append('file', file);
    return request<T>(path, { ...opts, method: 'POST', body: form });
  },
};
