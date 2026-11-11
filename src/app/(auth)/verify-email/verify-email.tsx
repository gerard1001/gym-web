'use client';

import { CircleCheck, CircleX, LoaderCircle } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';

import { Button } from '@/components/ui/button';
import { useVerifyEmail } from '@/features/auth/queries';

import { AuthCard, AuthIcon } from '../_components/auth-card';

export function VerifyEmail() {
  const t = useTranslations('verifyEmail');
  const token = useSearchParams().get('token') ?? '';
  const verify = useVerifyEmail();
  const { mutate } = verify;

  // Tokens are single-use: send it exactly once, even under Strict Mode's double effects.
  const sent = useRef(false);
  useEffect(() => {
    if (!token || sent.current) return;
    sent.current = true;
    mutate(token);
  }, [token, mutate]);

  const cta = (
    <Button asChild size="lg" className="w-full">
      <Link href="/dashboard">{t('continue')}</Link>
    </Button>
  );

  if (!token) {
    return (
      <AuthCard
        icon={
          <AuthIcon tone="destructive">
            <CircleX />
          </AuthIcon>
        }
        title={t('failedTitle')}
        subtitle={t('missingToken')}
      />
    );
  }
  if (verify.isSuccess) {
    return (
      <AuthCard
        icon={
          <AuthIcon tone="success">
            <CircleCheck />
          </AuthIcon>
        }
        title={t('doneTitle')}
        subtitle={t('doneBody')}
      >
        {cta}
      </AuthCard>
    );
  }
  if (verify.isError) {
    return (
      <AuthCard
        icon={
          <AuthIcon tone="destructive">
            <CircleX />
          </AuthIcon>
        }
        title={t('failedTitle')}
        subtitle={t('failedBody')}
      >
        {cta}
      </AuthCard>
    );
  }
  return (
    <AuthCard
      icon={
        <AuthIcon>
          <LoaderCircle className="animate-spin" />
        </AuthIcon>
      }
      title={t('verifying')}
    />
  );
}
