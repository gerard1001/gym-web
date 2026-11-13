import type { Metadata } from 'next';

import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { SellMembership } from './sell-membership';

export const metadata: Metadata = { title: 'Sell a membership' };

export default function SellPage() {
  // ?start=YYYY-MM-DD (from the member calendar) is read from the URL
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] rounded-2xl" />}>
      <SellMembership />
    </Suspense>
  );
}
