import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { AdminBilling } from './admin-billing';

export const metadata: Metadata = { title: 'GymPin billing · Admin', robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <AdminBilling />
    </Suspense>
  );
}
