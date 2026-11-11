'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { MailX } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { PasswordInput } from '@/components/password-input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useAcceptInvitation, useInvitation } from '@/features/auth/queries';
import { applyServerErrors } from '@/lib/forms';
import { acceptInvitationSchema, type InvitationDescription } from '@/shared';

import { AuthCard, AuthCardSkeleton, AuthIcon, FormError } from '../../_components/auth-card';

export function AcceptInvitation() {
  const t = useTranslations('invite');
  const { token } = useParams<{ token: string }>();
  const invitation = useInvitation(token);

  if (invitation.isPending) return <AuthCardSkeleton />;
  if (invitation.isError) {
    return (
      <AuthCard
        icon={
          <AuthIcon tone="destructive">
            <MailX />
          </AuthIcon>
        }
        title={t('invalidTitle')}
        subtitle={t('invalidBody')}
      >
        <Button asChild size="lg" variant="outline" className="w-full">
          <Link href="/sign-in">{t('signIn')}</Link>
        </Button>
      </AuthCard>
    );
  }
  return <AcceptForm token={token} invitation={invitation.data} />;
}

const base = acceptInvitationSchema.shape;
// Existing account: only its password. New account: name + a new password (shared rules).
const existingSchema = z.object({ password: z.string().min(1, 'Password is required') });
const newSchema = z.object({ fullName: base.fullName.unwrap(), password: base.password.unwrap() });

function AcceptForm({ token, invitation }: { token: string; invitation: InvitationDescription }) {
  const t = useTranslations('invite');
  const tc = useTranslations('common');
  const tr = useTranslations('roles');
  const treg = useTranslations('register');
  const router = useRouter();
  const accept = useAcceptInvitation(token);
  const { hasAccount, gymName, email, role } = invitation;

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<{ fullName?: string; password: string }>({
    resolver: zodResolver(hasAccount ? existingSchema : newSchema),
    defaultValues: { fullName: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await accept.mutateAsync(hasAccount ? { password: values.password } : values);
      router.replace('/dashboard');
      router.refresh();
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  return (
    <AuthCard
      title={t('title', { gym: gymName })}
      subtitle={
        <span className="flex flex-wrap items-center gap-2">
          {t('subtitle', { role: tr(role) })}
          <Badge variant="pop">{tr(role)}</Badge>
        </span>
      }
    >
      <form onSubmit={onSubmit} noValidate>
        <FieldGroup>
          <p className="rounded-xl bg-muted px-4 py-3 text-body">
            {hasAccount ? t('existingAccount', { email }) : t('newAccount', { email })}
          </p>

          {hasAccount ? null : (
            <Field data-invalid={!!errors.fullName}>
              <FieldLabel htmlFor="fullName">{tc('fullName')}</FieldLabel>
              <Input
                id="fullName"
                autoComplete="name"
                autoFocus
                aria-invalid={!!errors.fullName}
                {...register('fullName')}
              />
              <FieldError errors={[errors.fullName]} />
            </Field>
          )}

          <Field data-invalid={!!errors.password}>
            <div className="flex items-center justify-between">
              <FieldLabel htmlFor="password">{tc('password')}</FieldLabel>
              {hasAccount ? (
                <Link
                  href="/forgot-password"
                  className="text-caption font-semibold text-link hover:underline"
                >
                  {t('forgot')}
                </Link>
              ) : null}
            </div>
            {/* the account's email as a hidden username, so password managers fill the right entry */}
            <input type="email" value={email} autoComplete="username" readOnly hidden />
            <PasswordInput
              id="password"
              autoComplete={hasAccount ? 'current-password' : 'new-password'}
              autoFocus={hasAccount}
              aria-invalid={!!errors.password}
              {...register('password')}
            />
            {hasAccount ? null : <FieldDescription>{treg('passwordHint')}</FieldDescription>}
            <FieldError errors={[errors.password]} />
          </Field>

          <FormError message={errors.root?.server?.message} />

          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
            {t('submit', { gym: gymName })}
          </Button>
        </FieldGroup>
      </form>
    </AuthCard>
  );
}
