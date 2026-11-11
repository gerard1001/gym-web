'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { PasswordInput } from '@/components/password-input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useLogin } from '@/features/auth/queries';
import { homeFor, safeNext } from '@/features/auth/redirects';
import { applyServerErrors } from '@/lib/forms';
import { loginSchema } from '@/shared';

import { AuthCard, FormError } from '../_components/auth-card';

type FormIn = z.input<typeof loginSchema>;

export function SignInForm() {
  const t = useTranslations('signIn');
  const tc = useTranslations('common');
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next');
  const expired = params.get('reason') === 'expired';
  const login = useLogin();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormIn>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const session = await login.mutateAsync({ email: values.email, password: values.password });
      router.replace(safeNext(next, homeFor(session)));
      router.refresh();
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  return (
    <AuthCard
      title={t('title')}
      subtitle={t('subtitle')}
      footer={
        <>
          {t('noAccount')}{' '}
          <Link href="/register" className="font-semibold text-link hover:underline">
            {t('register')}
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate>
        <FieldGroup>
          {expired ? (
            <Alert variant="info">
              <AlertDescription>{t('sessionEnded')}</AlertDescription>
            </Alert>
          ) : null}

          <Field data-invalid={!!errors.email}>
            <FieldLabel htmlFor="email">{tc('email')}</FieldLabel>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              autoFocus
              aria-invalid={!!errors.email}
              {...register('email')}
            />
            <FieldError errors={[errors.email]} />
          </Field>

          <Field data-invalid={!!errors.password}>
            <div className="flex items-center justify-between">
              <FieldLabel htmlFor="password">{tc('password')}</FieldLabel>
              <Link href="/forgot-password" className="text-caption font-semibold text-link hover:underline">
                {t('forgot')}
              </Link>
            </div>
            <PasswordInput
              id="password"
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              {...register('password')}
            />
            <FieldError errors={[errors.password]} />
          </Field>

          <FormError message={errors.root?.server?.message} />

          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
            {t('submit')}
          </Button>
        </FieldGroup>
      </form>
    </AuthCard>
  );
}
