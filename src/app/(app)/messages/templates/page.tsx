import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { TemplatesPage } from './templates-page';

export const metadata: Metadata = { title: 'Message templates' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <TemplatesPage />
    </Suspense>
  );
}
