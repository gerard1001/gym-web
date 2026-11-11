import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { EquipmentPage } from './equipment-page';

export const metadata: Metadata = { title: 'Equipment' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <EquipmentPage />
    </Suspense>
  );
}
