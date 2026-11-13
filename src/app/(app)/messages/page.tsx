import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { MessagesPage } from './messages-page';

export const metadata: Metadata = { title: 'Messages' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <MessagesPage />
    </Suspense>
  );
}
