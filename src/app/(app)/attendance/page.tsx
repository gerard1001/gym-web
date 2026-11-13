import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { AttendancePage } from './attendance-page';

export const metadata: Metadata = { title: 'Attendance' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <AttendancePage />
    </Suspense>
  );
}
