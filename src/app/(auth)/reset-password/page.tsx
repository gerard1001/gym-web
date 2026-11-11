import type { Metadata } from 'next';
import { Suspense } from 'react';

import { AuthCardSkeleton } from '../_components/auth-card';

import { ResetPasswordForm } from './reset-password-form';

export const metadata: Metadata = { title: 'Choose a new password' };

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<AuthCardSkeleton />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
