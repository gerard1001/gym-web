import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { EquipmentDetailView } from './equipment-detail';

export const metadata: Metadata = { title: 'Equipment' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-[32rem] rounded-2xl" />}>
      <EquipmentDetailView />
    </Suspense>
  );
}
