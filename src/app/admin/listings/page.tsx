import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { Listings } from './listings';

export const metadata: Metadata = { title: 'Listings · Admin', robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <Listings />
    </Suspense>
  );
}
