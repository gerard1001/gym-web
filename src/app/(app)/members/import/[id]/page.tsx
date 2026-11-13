import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { ImportJob } from './import-job';

export const metadata: Metadata = { title: 'Import members' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <ImportJob />
    </Suspense>
  );
}
