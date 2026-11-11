import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { GroupsList } from './groups-list';

export const metadata: Metadata = { title: 'Groups' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <GroupsList />
    </Suspense>
  );
}
