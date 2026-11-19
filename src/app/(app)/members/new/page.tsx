import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { NewMember } from './new-member';

export const metadata: Metadata = { title: 'Add a member' };

export default function NewMemberPage() {
  // ?name / ?phone / ?email prefill the form (read from the URL)
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-[36rem] max-w-3xl rounded-2xl" />}>
      <NewMember />
    </Suspense>
  );
}
