import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { InvoicesPage } from './invoices-page';

export const metadata: Metadata = { title: 'Invoices & billing' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <InvoicesPage />
    </Suspense>
  );
}
