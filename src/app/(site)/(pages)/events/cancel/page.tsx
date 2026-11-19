import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { CancelSignup } from './cancel-signup';

export const metadata: Metadata = { title: 'Cancel your place', robots: { index: false } };

export default function Page() {
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <Suspense fallback={<Skeleton className="h-48 rounded-2xl" />}>
        <CancelSignup />
      </Suspense>
    </div>
  );
}
