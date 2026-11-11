'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { CircleCheck, LinkIcon } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { PasswordInput } from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { useResetPassword } from '@/features/auth/queries';
import { applyServerErrors } from '@/lib/forms';
import { resetPasswordSchema } from '@/shared';

import { AuthCard, AuthIcon, FormError } from '../_components/auth-card';

export function ResetPasswordForm() {
  const t = useTranslations('resetPassword');
  const token = useSearchParams().get('token') ?? '';
  const reset = useResetPassword();

  // the shared schema's password rules, plus "type it twice"
  const schema = z
    .object({ password: resetPasswordSchema.shape.password, confirm: z.string() })
    .refine((v) => v.password === v.confirm, { path: ['confirm'], message: t('mismatch') });

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirm: '' },
  });

  if (!token) {
    return (
      <AuthCard
        icon={
          <AuthIcon tone="destructive">
            <LinkIcon />
          </AuthIcon>
        }
        title={t('title')}
        subtitle={t('missingToken')}
      >
        <Button asChild size="lg" className="w-full">
          <Link href="/forgot-password">{t('requestNew')}</Link>
        </Button>
      </AuthCard>
    );
  }

  if (reset.isSuccess) {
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
        <Button asChild size="lg" className="w-full">
          <Link href="/sign-in">{t('signIn')}</Link>
        </Button>
      </AuthCard>
    );
  }

  const onSubmit = handleSubmit(async ({ password }) => {
    try {
      await reset.mutateAsync({ token, password });
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  return (
    <AuthCard
      title={t('title')}
      subtitle={t('subtitle')}
      footer={
        <Link href="/forgot-password" className="font-semibold text-link hover:underline">
          {t('requestNew')}
        </Link>
      }
    >
      <form onSubmit={onSubmit} noValidate>
        <FieldGroup>
          <Field data-invalid={!!errors.password}>
            <FieldLabel htmlFor="password">{t('newPassword')}</FieldLabel>
            <PasswordInput
              id="password"
              autoComplete="new-password"
              autoFocus
              aria-invalid={!!errors.password}
              {...register('password')}
            />
            <FieldError errors={[errors.password]} />
          </Field>
          <Field data-invalid={!!errors.confirm}>
            <FieldLabel htmlFor="confirm">{t('confirm')}</FieldLabel>
            <PasswordInput
              id="confirm"
              autoComplete="new-password"
              aria-invalid={!!errors.confirm}
              {...register('confirm')}
            />
            <FieldError errors={[errors.confirm]} />
          </Field>
          {/* an expired or used token comes back as a form-level error */}
          <FormError message={errors.root?.server?.message} />
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
            {t('submit')}
          </Button>
        </FieldGroup>
      </form>
    </AuthCard>
  );
}
