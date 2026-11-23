import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';
import { getPublicCities } from '@/features/public/server';

import { GymDirectory } from './gym-directory';

export const metadata: Metadata = {
  title: 'Find a gym',
  description: 'Gyms in Rwanda, closest first: prices, opening hours and classes, on a list or a map.',
};

export default async function Page() {
  const cities = (await getPublicCities()) ?? [];
  return (
    <Suspense fallback={<Skeleton className="mx-auto my-10 h-96 max-w-6xl rounded-2xl" />}>
      <GymDirectory cities={cities} />
    </Suspense>
  );
}
