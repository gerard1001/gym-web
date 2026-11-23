import type { Metadata } from 'next';
import { Suspense } from 'react';

import { DashboardHome, DashboardSkeleton } from './dashboard-home';

export const metadata: Metadata = { title: 'Dashboard' };

export default function DashboardPage() {
  // the Today / Insights tab is in the URL
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardHome />
    </Suspense>
  );
}
