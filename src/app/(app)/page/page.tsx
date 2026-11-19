import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { GymPageEditorScreen } from './gym-page-editor';

export const metadata: Metadata = { title: 'My gym page' };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] rounded-2xl" />}>
      <GymPageEditorScreen />
    </Suspense>
  );
}
