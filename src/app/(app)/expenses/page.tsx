import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { ExpensesPage } from './expenses-page';

export const metadata: Metadata = { title: 'Expenses' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <ExpensesPage />
    </Suspense>
  );
}
