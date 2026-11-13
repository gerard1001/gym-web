import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { ClassesPage } from './classes-page';

export const metadata: Metadata = { title: 'Classes' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <ClassesPage />
    </Suspense>
  );
}
