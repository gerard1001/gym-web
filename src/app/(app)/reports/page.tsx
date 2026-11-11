import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { ReportsPage } from './reports-page';

export const metadata: Metadata = { title: 'Reports' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <ReportsPage />
    </Suspense>
  );
}
