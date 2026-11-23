import {
  MutationCache,
  QueryCache,
  QueryClient,
  defaultShouldDehydrateQuery,
  isServer,
} from '@tanstack/react-query';

import { attentionKeys } from '@/features/attention/keys';
import { authKeys } from '@/features/auth/keys';
import { dashboardKeys } from '@/features/dashboard/keys';
import { SUPPORT_ENDED_FLAG } from '@/features/support/flag';
import { isApiError } from '@/lib/api/errors';
import { isPlanError, reportPlanError } from '@/lib/plan-errors';

/**
 * Summaries that depend on many areas (sidebar badges, dashboard). Any successful change in the
 * app can move them, so every mutation marks them stale; only what is on screen refetches.
 * Live events (features/live) do the same for changes made by other people.
 */
const SUMMARY_KEYS = [attentionKeys.all, dashboardKeys.all];

/**
 * The session ended (401 UNAUTHENTICATED): send the user to sign in, then back here.
 * Other 401s, like a wrong password (INVALID_CREDENTIALS), are form errors and stay on the page.
 */
function handleUnauthenticated(error: unknown) {
  if (isServer || !isApiError(error)) return;
  // GymPin stopped or archived this gym while staff were in it: the gym picker says why.
  if (error.code === 'GYM_UNAVAILABLE') {
    // a full reload, like below: the stopped gym's client state goes with it
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    if (!window.location.pathname.startsWith('/select-gym')) window.location.assign('/select-gym');
    return;
  }
  // A GymPin support visit ran out (or the admin lost admin rights): back to the admin console,
  // which says so once.
  if (error.code === 'SUPPORT_ENDED') {
    try {
      sessionStorage.setItem(SUPPORT_ENDED_FLAG, '1');
    } catch {
      // storage blocked: the console just won't say why
    }
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign('/admin');
    return;
  }
  if (error.code !== 'UNAUTHENTICATED') return;
  const here = window.location.pathname + window.location.search;
  if (window.location.pathname.startsWith('/sign-in')) return;
  // A full reload on purpose: it discards every bit of the ended session's client state.
  // (The query client lives outside React, so there is no router to use here anyway.)
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/sign-in?reason=expired&next=${encodeURIComponent(here)}`);
}

function makeQueryClient() {
  /** A 402 means the gym's plan state moved (trial ended, unpaid, limit hit): refresh the session's copy. */
  const onPlanError = (error: unknown, toast: boolean) => {
    if (isServer || !isPlanError(error)) return;
    void client.invalidateQueries({ queryKey: authKeys.me() });
    if (toast) reportPlanError(error);
  };
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        handleUnauthenticated(error);
        onPlanError(error, false);
      },
    }),
    mutationCache: new MutationCache({
      onError: (error) => {
        handleUnauthenticated(error);
        // Only changes get a toast: a page that can't load shows its own state.
        onPlanError(error, true);
      },
      onSuccess: () => {
        for (const queryKey of SUMMARY_KEYS) void client.invalidateQueries({ queryKey });
      },
    }),
    defaultOptions: {
      queries: {
        // Above zero so data prefetched on the server isn't immediately refetched on the client.
        staleTime: 60 * 1000,
        // 4xx answers won't change by retrying; only retry network/5xx failures.
        retry: (count, error) => {
          if (isApiError(error) && error.status >= 400 && error.status < 500) return false;
          return count < 2;
        },
      },
      dehydrate: {
        // Also send still-pending queries to the client, so server prefetches can stream.
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) || query.state.status === 'pending',
      },
    },
  });
  return client;
}

let browserQueryClient: QueryClient | undefined;

/**
 * Server: a new client per request (never share user data between requests).
 * Browser: one client for the app's lifetime, so React suspending during the
 * first render doesn't throw the cache away.
 */
export function getQueryClient() {
  if (isServer) return makeQueryClient();
  return (browserQueryClient ??= makeQueryClient());
}
