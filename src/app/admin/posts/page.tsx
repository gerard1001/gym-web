import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { PostReports } from './post-reports';

export const metadata: Metadata = { title: 'Reported posts · Admin', robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <PostReports />
    </Suspense>
  );
}
