import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { RefundsList } from './refunds-list';

export const metadata: Metadata = { title: 'Refunds' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <RefundsList />
    </Suspense>
  );
}
