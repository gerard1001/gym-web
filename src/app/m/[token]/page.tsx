import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { MemberPage } from './member-page';

/** Personal page: never indexed, never sends the link onwards as a referrer. */
export const metadata: Metadata = {
  title: 'My membership',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto mt-10 h-96 max-w-md rounded-2xl" />}>
      <MemberPage />
    </Suspense>
  );
}
