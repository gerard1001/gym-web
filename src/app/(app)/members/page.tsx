import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { MembersList } from './members-list';

export const metadata: Metadata = { title: 'Members' };

export default function MembersPage() {
  return (
    // filters live in the URL, read on the client behind this boundary
    <Suspense fallback={<Skeleton className="h-[36rem] rounded-2xl" />}>
      <MembersList />
    </Suspense>
  );
}
