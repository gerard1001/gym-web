/**
 * Query keys for the auth module. Kept out of queries.ts ('use client') so Server Components
 * can use them too, e.g. to seed the cache with the session they already read.
 */
export const authKeys = {
  all: ['auth'] as const,
  me: () => [...authKeys.all, 'me'] as const,
  sessions: () => [...authKeys.all, 'sessions'] as const,
  invitation: (token: string) => [...authKeys.all, 'invitation', token] as const,
};
