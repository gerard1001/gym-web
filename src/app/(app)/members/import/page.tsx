import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { ImportHome } from './import-home';

export const metadata: Metadata = { title: 'Import members' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <ImportHome />
    </Suspense>
  );
}
