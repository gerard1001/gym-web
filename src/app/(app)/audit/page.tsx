import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { AuditLog } from './audit-log';

export const metadata: Metadata = { title: 'Activity log' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-[36rem] rounded-2xl" />}>
      <AuditLog />
    </Suspense>
  );
}
