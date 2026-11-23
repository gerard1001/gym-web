import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { FullMap } from './full-map';

export const metadata: Metadata = {
  title: 'Gym map',
  description: 'Every gym around you on a map, with directions on foot, by moto or by car.',
};

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-[calc(100dvh-4rem)] w-full rounded-none" />}>
      <FullMap />
    </Suspense>
  );
}
