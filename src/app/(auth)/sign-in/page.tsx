import type { Metadata } from 'next';
import { Suspense } from 'react';

import { AuthCardSkeleton } from '../_components/auth-card';

import { SignInForm } from './sign-in-form';

export const metadata: Metadata = { title: 'Sign in' };

export default function SignInPage() {
  return (
    // the form reads ?next= from the URL, so it renders on request behind this boundary
    <Suspense fallback={<AuthCardSkeleton />}>
      <SignInForm />
    </Suspense>
  );
}
