import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { GymLifecycle } from './gym-lifecycle';

export const metadata: Metadata = { title: 'Gyms · Admin', robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <GymLifecycle />
    </Suspense>
  );
}
