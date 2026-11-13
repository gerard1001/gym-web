import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { InvoiceDocument } from './invoice-document';

export const metadata: Metadata = { title: 'GymPin invoice' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] rounded-2xl" />}>
      <InvoiceDocument />
    </Suspense>
  );
}
