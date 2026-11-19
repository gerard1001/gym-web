import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';
import { authKeys } from '@/features/auth/keys';
import { getSession } from '@/features/auth/server';
import { getQueryClient } from '@/lib/query/query-client';

import { AdminShell } from './_components/admin-shell';

/**
 * GymPin's own back office (platform admins). Outside the gym app on purpose: an admin may not
 * work in any gym. Not an admin → 404 (the backend checks again on every call).
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}

function AdminSkeleton() {
  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <div className="hidden bg-sidebar lg:block" />
      <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 lg:px-10 lg:py-8">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    </div>
  );
}

async function AdminGate({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) {
    const path = (await headers()).get('x-pathname') ?? '/admin';
    redirect(`/sign-in?reason=expired&next=${encodeURIComponent(path)}`);
  }
  if (!session.user.isPlatformAdmin) notFound();
  const queryClient = getQueryClient();
  queryClient.setQueryData(authKeys.me(), session);
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <AdminShell>
        <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>{children}</Suspense>
      </AdminShell>
    </HydrationBoundary>
  );
}
