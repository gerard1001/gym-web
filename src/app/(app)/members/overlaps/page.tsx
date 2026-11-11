import type { Metadata } from 'next';

import { OverlapReport } from './overlap-report';

export const metadata: Metadata = { title: 'Overlapping memberships' };

export default function OverlapsPage() {
  return <OverlapReport />;
}
