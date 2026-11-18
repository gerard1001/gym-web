import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { headers } from 'next/headers';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { notFound, redirect } from 'next/navigation';
import { Suspense } from 'react';

import { Logo } from '@/components/brand/logo';
import { Skeleton } from '@/components/ui/skeleton';
import { authKeys } from '@/features/auth/keys';
import { getSession } from '@/features/auth/server';
import { getQueryClient } from '@/lib/query/query-client';

/**
 * GymPin's own back office (platform admins). Outside the gym app on purpose: an admin may not
 * work in any gym. Not an admin → 404 (the backend checks again on every call).
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations('admin');
  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 border-b bg-sidebar text-sidebar-foreground">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link href="/admin/billing" aria-label={t('home')}>
            <Logo variant="inverse" size="sm" />
          </Link>
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-caption font-bold">{t('badge')}</span>
          <nav className="ml-4 hidden items-center gap-1 sm:flex">
            <Link
              href="/admin/billing"
              className="rounded-md px-2 py-1 text-caption font-semibold hover:bg-white/10"
            >
              {t('navBilling')}
            </Link>
            <Link
              href="/admin/gyms"
              className="rounded-md px-2 py-1 text-caption font-semibold hover:bg-white/10"
            >
              {t('navGyms')}
            </Link>
            <Link
              href="/admin/posts"
              className="rounded-md px-2 py-1 text-caption font-semibold hover:bg-white/10"
            >
              {t('navPosts')}
            </Link>
          </nav>
          <Link
            href="/select-gym"
            className="ml-auto text-caption font-semibold text-sidebar-foreground/80 hover:text-white"
          >
            {t('toGyms')}
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
        <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
          <AdminGate>{children}</AdminGate>
        </Suspense>
      </main>
    </div>
  );
}

async function AdminGate({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) {
    const path = (await headers()).get('x-pathname') ?? '/admin/billing';
    redirect(`/sign-in?reason=expired&next=${encodeURIComponent(path)}`);
  }
  if (!session.user.isPlatformAdmin) notFound();
  const queryClient = getQueryClient();
  queryClient.setQueryData(authKeys.me(), session);
  return <HydrationBoundary state={dehydrate(queryClient)}>{children}</HydrationBoundary>;
}
