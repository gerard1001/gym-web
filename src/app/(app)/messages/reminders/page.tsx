import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { RemindersPage } from './reminders-page';

export const metadata: Metadata = { title: 'Automatic reminders' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <RemindersPage />
    </Suspense>
  );
}
