'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { formatDistanceToNow } from 'date-fns';
import { BadgeCheck, CircleAlert, Laptop, Smartphone } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { type z } from 'zod';

import { FormError } from '@/components/form-error';
import { PasswordInput } from '@/components/password-input';
import { LanguageSelect } from '@/components/language-select';
import { PhoneInput } from '@/components/phone-input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useChangePassword,
  useMe,
  useRequestEmailVerification,
  useRevokeOtherSessions,
  useRevokeSession,
  useSessions,
  useUpdateProfile,
} from '@/features/auth/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatPhone } from '@/lib/format';
import { applyServerErrors } from '@/lib/forms';
import { changePasswordSchema, type MeResponse, updateProfileSchema } from '@/shared';

export function AccountSettings() {
  const t = useTranslations('account');
  const { data: me } = useMe();
  if (!me) return null;
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="space-y-1.5">
        <h1 className="text-h1">{t('title')}</h1>
        <p className="text-body text-muted-foreground">{t('subtitle')}</p>
      </header>
      <ProfileCard me={me} />
      <PasswordCard email={me.user.email} />
      <DevicesCard />
    </div>
  );
}

/* ─── Profile ─────────────────────────────────────────────────────────────── */

const profileSchema = updateProfileSchema.required({ fullName: true });

function ProfileCard({ me }: { me: MeResponse }) {
  const t = useTranslations('account');
  const tc = useTranslations('common');
  const update = useUpdateProfile();
  const verify = useRequestEmailVerification();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
    reset,
  } = useForm<z.input<typeof profileSchema>, unknown, z.output<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    // show the stored +250… number the way people type it
    defaultValues: {
      fullName: me.user.fullName,
      phone: me.user.phone ? formatPhone(me.user.phone) : '',
      language: me.user.language,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const user = await update.mutateAsync(values);
      reset({
        fullName: user.fullName,
        phone: user.phone ? formatPhone(user.phone) : '',
        language: user.language,
      });
      toast.success(t('profileSaved'));
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  const verified = !!me.user.emailVerifiedAt;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('profile')}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} noValidate>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="email">{tc('email')}</FieldLabel>
              {/* phones: the address on its own line, its status under it */}
              <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
                <Input
                  id="email"
                  type="email"
                  value={me.user.email}
                  readOnly
                  className="bg-muted/50 sm:max-w-sm sm:flex-1"
                />
                {verified ? (
                  <Badge variant="success">
                    <BadgeCheck data-icon="inline-start" /> {t('emailVerified')}
                  </Badge>
                ) : (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Badge variant="warning">
                      <CircleAlert data-icon="inline-start" /> {t('emailNotVerified')}
                    </Badge>
                    <Button
                      type="button"
                      variant="link"
                      size="sm"
                      disabled={verify.isSuccess}
                      onClick={() =>
                        verify.mutate(undefined, {
                          onSuccess: () => toast.success(t('verificationSent')),
                          onError: (err) => toast.error(errorMessage(err)),
                        })
                      }
                    >
                      {t('sendVerification')}
                    </Button>
                  </div>
                )}
              </div>
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field data-invalid={!!errors.fullName}>
                <FieldLabel htmlFor="fullName">{tc('fullName')}</FieldLabel>
                <Input
                  id="fullName"
                  autoComplete="name"
                  aria-invalid={!!errors.fullName}
                  {...register('fullName')}
                />
                <FieldError errors={[errors.fullName]} />
              </Field>
              <Field data-invalid={!!errors.phone}>
                <FieldLabel htmlFor="phone">
                  {tc('phone')} <span className="font-normal text-muted-foreground">({tc('optional')})</span>
                </FieldLabel>
                <PhoneInput id="phone" aria-invalid={!!errors.phone} {...register('phone')} />
                <FieldError errors={[errors.phone]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="language">{t('language')}</FieldLabel>
                <Controller
                  control={control}
                  name="language"
                  render={({ field }) => (
                    <LanguageSelect
                      id="language"
                      value={field.value ?? null}
                      onChange={field.onChange}
                      unsetLabel={t('languageGym')}
                    />
                  )}
                />
                <FieldDescription>{t('languageHint')}</FieldDescription>
              </Field>
            </div>
            <FormError message={errors.root?.server?.message} />
            <div className="flex justify-end">
              <Button type="submit" loading={isSubmitting} disabled={!isDirty} className="w-full sm:w-auto">
                {tc('save')}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}

/* ─── Password ────────────────────────────────────────────────────────────── */

function PasswordCard({ email }: { email: string }) {
  const t = useTranslations('account');
  const change = useChangePassword();
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof changePasswordSchema>>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await change.mutateAsync(values);
      reset();
      toast.success(t('passwordChanged'));
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('password')}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} noValidate>
          <FieldGroup>
            <input type="email" value={email} autoComplete="username" readOnly hidden />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field data-invalid={!!errors.currentPassword}>
                <FieldLabel htmlFor="currentPassword">{t('currentPassword')}</FieldLabel>
                <PasswordInput
                  id="currentPassword"
                  autoComplete="current-password"
                  aria-invalid={!!errors.currentPassword}
                  {...register('currentPassword')}
                />
                <FieldError errors={[errors.currentPassword]} />
              </Field>
              <Field data-invalid={!!errors.newPassword}>
                <FieldLabel htmlFor="newPassword">{t('newPassword')}</FieldLabel>
                <PasswordInput
                  id="newPassword"
                  autoComplete="new-password"
                  aria-invalid={!!errors.newPassword}
                  {...register('newPassword')}
                />
                <FieldError errors={[errors.newPassword]} />
              </Field>
            </div>
            <FormError message={errors.root?.server?.message} />
            <div className="flex justify-end">
              <Button type="submit" variant="outline" loading={isSubmitting} className="w-full sm:w-auto">
                {t('changePassword')}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}

/* ─── Devices ─────────────────────────────────────────────────────────────── */

function DevicesCard() {
  const t = useTranslations('account');
  const sessions = useSessions();
  const revoke = useRevokeSession();
  const revokeOthers = useRevokeOtherSessions();
  const others = sessions.data?.filter((s) => !s.current).length ?? 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('devices')}</CardTitle>
        <CardDescription>{t('devicesBody')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {sessions.isPending ? (
          <div className="space-y-3">
            <Skeleton className="h-14 rounded-xl" />
            <Skeleton className="h-14 rounded-xl" />
          </div>
        ) : (
          <ul className="divide-y">
            {sessions.data?.map((s) => {
              const mobile = /mobile|android|iphone/i.test(s.userAgent ?? '');
              const Icon = mobile ? Smartphone : Laptop;
              return (
                <li key={s.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted">
                    <Icon className="size-5 text-muted-foreground" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      <span className="truncate">{describeAgent(s.userAgent) ?? t('unknownDevice')}</span>
                      {s.current ? <Badge variant="pop">{t('thisDevice')}</Badge> : null}
                    </p>
                    <p className="text-caption text-muted-foreground">
                      {[
                        s.gym?.name,
                        s.ip,
                        t('lastActive', {
                          when: formatDistanceToNow(new Date(s.lastUsedAt), { addSuffix: true }),
                        }),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  {s.current ? null : (
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={revoke.isPending && revoke.variables === s.id}
                      onClick={() =>
                        revoke.mutate(s.id, { onError: (err) => toast.error(errorMessage(err)) })
                      }
                    >
                      {t('signOutDevice')}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {others > 0 ? (
          <Button
            variant="destructive"
            className="w-full sm:w-auto"
            loading={revokeOthers.isPending}
            onClick={() =>
              revokeOthers.mutate(undefined, {
                onSuccess: (r) => toast.success(t('signedOutOthers', { count: r.revoked })),
                onError: (err) => toast.error(errorMessage(err)),
              })
            }
          >
            {t('signOutOthers')}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

/** "Chrome on macOS" from a user-agent string; good enough to recognise your own devices. */
function describeAgent(ua: string | null): string | null {
  if (!ua) return null;
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /OPR\//.test(ua)
      ? 'Opera'
      : /Chrome\//.test(ua)
        ? 'Chrome'
        : /Firefox\//.test(ua)
          ? 'Firefox'
          : /Safari\//.test(ua)
            ? 'Safari'
            : null;
  const os = /Android/.test(ua)
    ? 'Android'
    : /iPhone|iPad/.test(ua)
      ? 'iOS'
      : /Mac OS X/.test(ua)
        ? 'macOS'
        : /Windows/.test(ua)
          ? 'Windows'
          : /Linux/.test(ua)
            ? 'Linux'
            : null;
  if (!browser && !os) return null;
  return [browser, os].filter(Boolean).join(' on ');
}
