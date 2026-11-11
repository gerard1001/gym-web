import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { InactiveMembers } from './inactive-members';

export const metadata: Metadata = { title: 'Members not coming in' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <InactiveMembers />
    </Suspense>
  );
}
