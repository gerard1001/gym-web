'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { MailCheck } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useForgotPassword } from '@/features/auth/queries';
import { applyServerErrors } from '@/lib/forms';
import { forgotPasswordSchema } from '@/shared';

import { AuthCard, AuthIcon, FormError } from '../_components/auth-card';

type FormIn = z.input<typeof forgotPasswordSchema>;

export function ForgotPasswordForm() {
  const t = useTranslations('forgotPassword');
  const tc = useTranslations('common');
  const forgot = useForgotPassword();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormIn>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: '' } });

  const backLink = (
    <Link href="/sign-in" className="font-semibold text-link hover:underline">
      {t('backToSignIn')}
    </Link>
  );

  if (forgot.isSuccess) {
    return (
      <AuthCard
        icon={
          <AuthIcon tone="success">
            <MailCheck />
          </AuthIcon>
        }
        title={t('sentTitle')}
        subtitle={t('sentBody', { email: forgot.variables })}
        footer={backLink}
      />
    );
  }

  const onSubmit = handleSubmit(async ({ email }) => {
    try {
      await forgot.mutateAsync(email);
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  return (
    <AuthCard title={t('title')} subtitle={t('subtitle')} footer={backLink}>
      <form onSubmit={onSubmit} noValidate>
        <FieldGroup>
          <Field data-invalid={!!errors.email}>
            <FieldLabel htmlFor="email">{tc('email')}</FieldLabel>
            <Input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoFocus
              aria-invalid={!!errors.email}
              {...register('email')}
            />
            <FieldError errors={[errors.email]} />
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
