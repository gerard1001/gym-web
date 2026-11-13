import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { RenewalsPage } from './renewals-page';

export const metadata: Metadata = { title: 'Renewals calendar' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-[36rem] rounded-2xl" />}>
      <RenewalsPage />
    </Suspense>
  );
}
