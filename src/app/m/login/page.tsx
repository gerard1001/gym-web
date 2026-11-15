import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { MemberLogin } from './member-login';

export const metadata: Metadata = {
  title: 'Member login',
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto mt-10 h-80 max-w-md rounded-2xl" />}>
      <MemberLogin />
    </Suspense>
  );
}
