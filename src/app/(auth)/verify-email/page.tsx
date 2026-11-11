import type { Metadata } from 'next';
import { Suspense } from 'react';

import { AuthCardSkeleton } from '../_components/auth-card';

import { VerifyEmail } from './verify-email';

export const metadata: Metadata = { title: 'Confirm your email' };

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<AuthCardSkeleton />}>
      <VerifyEmail />
    </Suspense>
  );
}
