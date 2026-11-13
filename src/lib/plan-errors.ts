import { type ApiError, isApiError } from '@/lib/api/errors';

/**
 * 402s from the GymPin plan: FEATURE_NOT_IN_PLAN { feature, upgradeTo }, PLAN_LIMIT { limit, max,
 * used }, GYM_RESTRICTED { status, area } (that area is paused until GymPin is paid). Extra fields are top-level on the error body.
 *
 * The query client (outside React) reports them here; the app shell registers the handler that
 * shows a toast with "Upgrade" / "Pay now" (it has translations and the router).
 */
export const PLAN_ERROR_CODES = ['FEATURE_NOT_IN_PLAN', 'PLAN_LIMIT', 'GYM_RESTRICTED'] as const;
export type PlanErrorCode = (typeof PLAN_ERROR_CODES)[number];

export function isPlanError(err: unknown): err is ApiError & { code: PlanErrorCode } {
  return isApiError(err) && err.status === 402 && (PLAN_ERROR_CODES as readonly string[]).includes(err.code);
}

let handler: ((err: ApiError & { code: PlanErrorCode }) => void) | null = null;

/** Returns an unregister function. */
export function onPlanError(fn: (err: ApiError & { code: PlanErrorCode }) => void) {
  handler = fn;
  return () => {
    if (handler === fn) handler = null;
  };
}

export function reportPlanError(err: unknown) {
  if (isPlanError(err)) handler?.(err);
}
