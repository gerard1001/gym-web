import type { Metadata } from 'next';
import { Suspense } from 'react';

import { AuthCardSkeleton } from '../../_components/auth-card';

import { AcceptInvitation } from './accept-invitation';

export const metadata: Metadata = { title: 'Join your gym', robots: { index: false } };

export default function InvitePage() {
  return (
    <Suspense fallback={<AuthCardSkeleton />}>
      <AcceptInvitation />
    </Suspense>
  );
}
