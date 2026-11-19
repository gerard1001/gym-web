import { uuid } from '@/lib/uuid';

/** Error shape returned by the backend's AllExceptionsFilter: `{ code, message, fieldErrors? }`. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: Record<string, string>;
  readonly data: Record<string, unknown>;

  constructor(init: {
    status: number;
    code: string;
    message: string;
    fieldErrors?: Record<string, string>;
    data?: Record<string, unknown>;
  }) {
    super(init.message);
    this.name = 'ApiError';
    this.status = init.status;
    this.code = init.code;
    this.fieldErrors = init.fieldErrors ?? {};
    this.data = init.data ?? {};
  }

  static network() {
    return new ApiError({
      status: 0,
      code: 'NETWORK',
      message: 'Could not reach the server. Check your connection and try again.',
    });
  }

  static async fromResponse(res: Response) {
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return new ApiError({
      status: res.status,
      code: typeof body.code === 'string' ? body.code : 'ERROR',
      message: typeof body.message === 'string' ? body.message : 'Something went wrong. Please try again.',
      fieldErrors: (body.fieldErrors as Record<string, string> | undefined) ?? {},
      data: body,
    });
  }
}

export const isApiError = (err: unknown): err is ApiError => err instanceof ApiError;

/** A message fit to show staff for any error (the backend's own message when it has one). */
export function errorMessage(err: unknown): string {
  if (!isApiError(err)) return 'Something went wrong. Please try again.';
  if (err.code === 'RATE_LIMITED') return 'Too many attempts. Wait a minute, then try again.';
  if (err.status >= 500) return 'Something went wrong on our side. Please try again.';
  return err.message;
}

/** A fresh key per user action, so retries and double-clicks never create duplicate payments. */
export function idempotencyKey() {
  return uuid();
}
