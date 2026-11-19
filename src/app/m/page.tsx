import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { MemberPage } from './[token]/member-page';

/** The member page for a member signed in by phone (no personal link needed). */
export const metadata: Metadata = {
  title: 'My membership',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto mt-10 h-96 max-w-md rounded-2xl" />}>
      <MemberPage session />
    </Suspense>
  );
}
