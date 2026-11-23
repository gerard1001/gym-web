import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { ListingReview } from './listing-review';

export const metadata: Metadata = { title: 'Review a listing · Admin', robots: { index: false } };

export default function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <Review params={params} />
    </Suspense>
  );
}

async function Review({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  return <ListingReview tenantId={tenantId} />;
}
