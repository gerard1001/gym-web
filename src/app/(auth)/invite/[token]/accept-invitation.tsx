'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, MailCheck, MailX } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { PasswordInput } from '@/components/password-input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useAcceptInvitation, useInvitation, useSendInvitationCode } from '@/features/auth/queries';
import { errorMessage, isApiError } from '@/lib/api/errors';
import { applyServerErrors } from '@/lib/forms';
import { acceptInvitationSchema, type InvitationCodeSent, type InvitationDescription } from '@/shared';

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
  const sendCode = useSendInvitationCode(token);
  const { hasAccount, needsCode, gymName, email, role } = invitation;
  // New accounts: name + password first, then the code we email (step 2).
  const [details, setDetails] = useState<{ fullName: string; password: string } | null>(null);
  const [sent, setSent] = useState<InvitationCodeSent | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<{ fullName?: string; password: string }>({
    resolver: zodResolver(hasAccount ? existingSchema : newSchema),
    defaultValues: { fullName: '', password: '' },
  });

  const joined = () => {
    router.replace('/dashboard');
    router.refresh();
  };

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (needsCode) {
        const fullName = values.fullName ?? '';
        try {
          setSent(await sendCode.mutateAsync());
        } catch (err) {
          // A code went out a moment ago: it still works, so go on to enter it.
          if (!isApiError(err) || err.code !== 'CODE_RECENTLY_SENT') throw err;
          setSent(null);
        }
        setDetails({ fullName, password: values.password });
        return;
      }
      await accept.mutateAsync(hasAccount ? { password: values.password } : values);
      joined();
    } catch (err) {
      if (isApiError(err) && (err.code === 'TOO_MANY_CODES' || err.code === 'EMAIL_FAILED')) {
        setError('root.server', { message: t(`errors.${err.code}`) });
        return;
      }
      applyServerErrors(err, setError);
    }
  });

  if (details) {
    return (
      <CodeStep
        email={sent?.sentTo ?? email}
        initialWait={sent?.resendAfterSeconds ?? 60}
        gymName={gymName}
        onBack={() => setDetails(null)}
        onResend={async () => setSent(await sendCode.mutateAsync())}
        onVerify={async (code) => {
          await accept.mutateAsync({ ...details, code });
          joined();
        }}
      />
    );
  }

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
            {needsCode ? t('continue') : t('submit', { gym: gymName })}
          </Button>
        </FieldGroup>
      </form>
    </AuthCard>
  );
}

/** Step 2 for new accounts: the 6-digit code emailed to the invited address. */
function CodeStep({
  email,
  initialWait,
  gymName,
  onBack,
  onResend,
  onVerify,
}: {
  email: string;
  initialWait: number;
  gymName: string;
  onBack: () => void;
  onResend: () => Promise<void>;
  onVerify: (code: string) => Promise<void>;
}) {
  const t = useTranslations('invite');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [busy, setBusy] = useState<'verify' | 'resend' | null>(null);
  const [wait, setWait] = useState(initialWait);

  useEffect(() => {
    if (wait <= 0) return;
    const id = window.setTimeout(() => setWait((w) => w - 1), 1000);
    return () => window.clearTimeout(id);
  }, [wait]);

  const verify = async () => {
    setBusy('verify');
    setError(null);
    try {
      await onVerify(code.trim());
    } catch (err) {
      if (isApiError(err) && err.code === 'CODE_EXPIRED') setExpired(true);
      // CODE_WRONG's message says how many tries are left; prefer it over the bare field error.
      const own = isApiError(err) && (err.code === 'CODE_WRONG' || err.code === 'CODE_EXPIRED');
      setError(own || !isApiError(err) ? errorMessage(err) : (err.fieldErrors.code ?? errorMessage(err)));
    } finally {
      setBusy(null);
    }
  };

  const resend = async () => {
    setBusy('resend');
    setError(null);
    try {
      await onResend();
      setCode('');
      setExpired(false);
      setWait(60);
    } catch (err) {
      if (isApiError(err) && err.code === 'CODE_RECENTLY_SENT') {
        // Extra error fields are top-level: { code, message, retryAfterSeconds }
        const retry = err.data.retryAfterSeconds;
        setWait(typeof retry === 'number' ? retry : 60);
      } else if (isApiError(err) && (err.code === 'TOO_MANY_CODES' || err.code === 'EMAIL_FAILED')) {
        setError(t(`errors.${err.code}`));
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setBusy(null);
    }
  };

  return (
    <AuthCard
      icon={
        <AuthIcon>
          <MailCheck />
        </AuthIcon>
      }
      title={t('codeTitle')}
      subtitle={t('codeBody', { email })}
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (/^\d{6}$/.test(code.trim())) void verify();
        }}
      >
        <FieldGroup>
          <Field data-invalid={!!error}>
            <FieldLabel htmlFor="code">{t('code')}</FieldLabel>
            <Input
              id="code"
              autoFocus
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="h-14 text-center font-mono text-2xl tracking-[0.5em]"
              aria-invalid={!!error}
            />
            <FieldDescription>{t('codeHint')}</FieldDescription>
          </Field>

          <FormError message={error ?? undefined} />

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={code.length !== 6 || expired}
            loading={busy === 'verify'}
          >
            {t('submit', { gym: gymName })}
          </Button>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button type="button" variant="ghost" size="sm" className="-ml-2" onClick={onBack}>
              <ArrowLeft data-icon="inline-start" /> {t('back')}
            </Button>
            <Button
              type="button"
              variant={expired ? 'default' : 'outline'}
              size="sm"
              disabled={wait > 0}
              loading={busy === 'resend'}
              onClick={() => void resend()}
            >
              {wait > 0 ? t('resendIn', { seconds: wait }) : t('resend')}
            </Button>
          </div>
        </FieldGroup>
      </form>
    </AuthCard>
  );
}
