import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';

import { AppShell } from '@/components/app-shell/app-shell';
import { AppShellSkeleton } from '@/components/app-shell/app-shell-skeleton';
import { authKeys } from '@/features/auth/keys';
import { getSession } from '@/features/auth/server';
import { getQueryClient } from '@/lib/query/query-client';

/**
 * The gym app. The session is read per request, so it streams in behind Suspense
 * (Cache Components); the skeleton shell shows instantly.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AppShellSkeleton />}>
      <SessionGate>{children}</SessionGate>
    </Suspense>
  );
}

async function SessionGate({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  if (!session) {
    const path = (await headers()).get('x-pathname') ?? '/dashboard';
    redirect(`/sign-in?reason=expired&next=${encodeURIComponent(path)}`);
  }
  // Signed in, but not working in a gym right now (several gyms, or platform admin).
  if (!session.tenant) redirect('/select-gym');

  // Hand the session we just read to the client cache, so useMe() has it immediately.
  const queryClient = getQueryClient();
  queryClient.setQueryData(authKeys.me(), session);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <AppShell>{children}</AppShell>
    </HydrationBoundary>
  );
}
