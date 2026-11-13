import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { ClaimsPage } from './claims-page';

export const metadata: Metadata = { title: 'Payments to confirm' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <ClaimsPage />
    </Suspense>
  );
}
