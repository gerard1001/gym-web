import {
  MutationCache,
  QueryCache,
  QueryClient,
  defaultShouldDehydrateQuery,
  isServer,
} from '@tanstack/react-query';

import { isApiError } from '@/lib/api/errors';

/**
 * The session ended (401 UNAUTHENTICATED): send the user to sign in, then back here.
 * Other 401s, like a wrong password (INVALID_CREDENTIALS), are form errors and stay on the page.
 */
function handleUnauthenticated(error: unknown) {
  if (isServer || !isApiError(error) || error.code !== 'UNAUTHENTICATED') return;
  const here = window.location.pathname + window.location.search;
  if (window.location.pathname.startsWith('/sign-in')) return;
  // A full reload on purpose: it discards every bit of the ended session's client state.
  // (The query client lives outside React, so there is no router to use here anyway.)
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/sign-in?reason=expired&next=${encodeURIComponent(here)}`);
}

function makeQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({ onError: handleUnauthenticated }),
    mutationCache: new MutationCache({ onError: handleUnauthenticated }),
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
