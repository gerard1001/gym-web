import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { BillingPage } from './billing-page';

export const metadata: Metadata = { title: 'GymPin plan & billing' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] rounded-2xl" />}>
      <BillingPage />
    </Suspense>
  );
}
