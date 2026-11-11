import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { SessionDetail } from './session-detail';

export const metadata: Metadata = { title: 'Class session' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <SessionDetail />
    </Suspense>
  );
}
