'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Controller, type FieldPath, useForm } from 'react-hook-form';
import type { z } from 'zod';

import { PasswordInput } from '@/components/password-input';
import { PhoneInput } from '@/components/phone-input';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useRegisterGym } from '@/features/auth/queries';
import { applyServerErrors } from '@/lib/forms';
import { cn } from '@/lib/utils';
import { COMMON_TIMEZONES, SUPPORTED_CURRENCIES, registerGymSchema } from '@/shared';

import { AuthCard, FormError } from '../_components/auth-card';

type FormIn = z.input<typeof registerGymSchema>;
type FormOut = z.output<typeof registerGymSchema>;

const STEP_FIELDS: FieldPath<FormIn>[][] = [
  ['gymName', 'gymPhone', 'gymEmail', 'address', 'currency'],
  ['ownerName', 'ownerEmail', 'password'],
];

export function RegisterForm() {
  const t = useTranslations('register');
  const tc = useTranslations('common');
  const router = useRouter();
  const registerGym = useRegisterGym();
  const [step, setStep] = useState(0);

  const {
    register,
    control,
    trigger,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(registerGymSchema),
    defaultValues: {
      gymName: '',
      gymPhone: '',
      gymEmail: '',
      address: '',
      currency: 'RWF',
      timezone: COMMON_TIMEZONES[0],
      ownerName: '',
      ownerEmail: '',
      password: '',
    },
  });

  const next = async () => {
    if (await trigger(STEP_FIELDS[0], { shouldFocus: true })) setStep(1);
  };

  const onSubmit = handleSubmit(
    async (values) => {
      try {
        await registerGym.mutateAsync(values);
        router.replace('/onboarding');
        router.refresh();
      } catch (err) {
        applyServerErrors(err, setError);
        // a server error on a gym field: go back to the step that has it
        if (STEP_FIELDS[0].some((f) => f in ((err as { fieldErrors?: object }).fieldErrors ?? {})))
          setStep(0);
      }
    },
    (fieldErrors) => {
      if (STEP_FIELDS[0].some((f) => f in fieldErrors)) setStep(0);
    },
  );

  return (
    <AuthCard
      title={t('title')}
      subtitle={t('subtitle')}
      footer={
        <>
          {t('haveAccount')}{' '}
          <Link href="/sign-in" className="font-semibold text-link hover:underline">
            {t('signIn')}
          </Link>
        </>
      }
    >
      <form onSubmit={step === 0 ? (e) => (e.preventDefault(), void next()) : onSubmit} noValidate>
        <FieldGroup>
          <Steps
            step={step}
            labels={[t('stepGym'), t('stepAccount')]}
            caption={t('stepOf', { current: step + 1, total: 2 })}
          />

          <div className={cn('contents', step !== 0 && 'hidden')}>
            <Field data-invalid={!!errors.gymName}>
              <FieldLabel htmlFor="gymName">{t('gymName')}</FieldLabel>
              <Input
                id="gymName"
                placeholder={t('gymNamePlaceholder')}
                autoComplete="organization"
                aria-invalid={!!errors.gymName}
                {...register('gymName')}
              />
              <FieldError errors={[errors.gymName]} />
            </Field>
            <Field data-invalid={!!errors.gymPhone}>
              <FieldLabel htmlFor="gymPhone">{t('gymPhone')}</FieldLabel>
              <PhoneInput id="gymPhone" aria-invalid={!!errors.gymPhone} {...register('gymPhone')} />
              <FieldError errors={[errors.gymPhone]} />
            </Field>
            <Field data-invalid={!!errors.gymEmail}>
              <FieldLabel htmlFor="gymEmail">{t('gymEmail')}</FieldLabel>
              <Input
                id="gymEmail"
                type="email"
                inputMode="email"
                aria-invalid={!!errors.gymEmail}
                {...register('gymEmail')}
              />
              <FieldError errors={[errors.gymEmail]} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">
              <Field data-invalid={!!errors.address}>
                <FieldLabel htmlFor="address">
                  {t('address')} <span className="font-normal text-muted-foreground">({tc('optional')})</span>
                </FieldLabel>
                <Input
                  id="address"
                  placeholder={t('addressPlaceholder')}
                  autoComplete="street-address"
                  {...register('address')}
                />
                <FieldError errors={[errors.address]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="currency">{t('currency')}</FieldLabel>
                <Controller
                  control={control}
                  name="currency"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="currency" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SUPPORTED_CURRENCIES.map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
            </div>
            <Button type="submit" size="lg" className="w-full">
              {tc('continue')}
            </Button>
          </div>

          <div className={cn('contents', step !== 1 && 'hidden')}>
            <Field data-invalid={!!errors.ownerName}>
              <FieldLabel htmlFor="ownerName">{t('ownerName')}</FieldLabel>
              <Input
                id="ownerName"
                autoComplete="name"
                aria-invalid={!!errors.ownerName}
                {...register('ownerName')}
              />
              <FieldError errors={[errors.ownerName]} />
            </Field>
            <Field data-invalid={!!errors.ownerEmail}>
              <FieldLabel htmlFor="ownerEmail">{t('ownerEmail')}</FieldLabel>
              <Input
                id="ownerEmail"
                type="email"
                inputMode="email"
                autoComplete="email"
                aria-invalid={!!errors.ownerEmail}
                {...register('ownerEmail')}
              />
              <FieldDescription>{t('ownerEmailHint')}</FieldDescription>
              <FieldError errors={[errors.ownerEmail]} />
            </Field>
            <Field data-invalid={!!errors.password}>
              <FieldLabel htmlFor="password">{t('password')}</FieldLabel>
              <PasswordInput
                id="password"
                autoComplete="new-password"
                aria-invalid={!!errors.password}
                {...register('password')}
              />
              <FieldDescription>{t('passwordHint')}</FieldDescription>
              <FieldError errors={[errors.password]} />
            </Field>

            <FormError message={errors.root?.server?.message} />

            <div className="flex gap-3">
              <Button type="button" variant="outline" size="lg" onClick={() => setStep(0)}>
                <ArrowLeft data-icon="inline-start" />
                {tc('back')}
              </Button>
              <Button type="submit" size="lg" className="flex-1" loading={isSubmitting}>
                {t('submit')}
              </Button>
            </div>
          </div>
        </FieldGroup>
      </form>
    </AuthCard>
  );
}

function Steps({ step, labels, caption }: { step: number; labels: string[]; caption: string }) {
  return (
    <div className="space-y-2">
      <div className="flex gap-2" aria-hidden>
        {labels.map((label, i) => (
          <span
            key={label}
            className={cn('h-1.5 flex-1 rounded-full', i <= step ? 'bg-primary' : 'bg-muted')}
          />
        ))}
      </div>
      <p className="text-caption text-muted-foreground">
        <span className="font-bold text-foreground">{labels[step]}</span> · {caption}
      </p>
    </div>
  );
}
