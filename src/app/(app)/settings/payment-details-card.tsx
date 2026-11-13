'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { PhoneInput } from '@/components/phone-input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useUpdateTenant } from '@/features/tenant/queries';
import { formatPhone } from '@/lib/format';
import { applyServerErrors } from '@/lib/forms';
import { type TenantSettings, gymPaymentDetailsSchema } from '@/shared';
import { useHasFeature } from '@/features/saas/queries';
import { UpgradeCard } from '@/components/plan/upgrade-card';

type FormIn = z.input<typeof gymPaymentDetailsSchema>;
type FormOut = z.output<typeof gymPaymentDetailsSchema>;

/**
 * How members pay the gym directly from their personal page (MoMo, Airtel, bank). With
 * "Accept payments" on, members can send "I paid" with their transaction ID for staff to confirm.
 */
export function PaymentDetailsCard({ settings: s }: { settings: TenantSettings }) {
  const hasMemberPage = useHasFeature('member_page');
  const t = useTranslations('settings.payTo');
  const update = useUpdateTenant();
  const d = s.paymentDetails;
  const form = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(gymPaymentDetailsSchema),
    defaultValues: {
      enabled: d?.enabled ?? false,
      momoPayCode: d?.momoPayCode ?? '',
      momoNumber: d?.momoNumber ? formatPhone(d.momoNumber) : '',
      momoName: d?.momoName ?? '',
      airtelNumber: d?.airtelNumber ? formatPhone(d.airtelNumber) : '',
      airtelName: d?.airtelName ?? '',
      bankName: d?.bankName ?? '',
      bankAccount: d?.bankAccount ?? '',
      bankAccountName: d?.bankAccountName ?? '',
      note: d?.note ?? '',
    },
  });
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    getValues,
    formState: { errors, isSubmitting, isDirty },
  } = form;
  const enabled = useWatch({ control, name: 'enabled' });
  const values = useWatch({ control });
  const nothingToPayTo =
    !values.momoPayCode && !values.momoNumber && !values.airtelNumber && !values.bankAccount;

  const save = handleSubmit(async (paymentDetails) => {
    try {
      await update.mutateAsync({ paymentDetails });
      reset(getValues());
      toast.success(t('saved'));
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-1">{t('title')}</CardTitle>
        <CardDescription>{t('body')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {hasMemberPage ? null : <UpgradeCard feature="member_page" />}
        <form onSubmit={save} noValidate>
          <FieldGroup>
            <Controller
              control={control}
              name="enabled"
              render={({ field }) => (
                <Field orientation="horizontal">
                  <FieldContent>
                    <FieldLabel htmlFor="pt-enabled">{t('enabled')}</FieldLabel>
                    <FieldDescription>{t('enabledHint')}</FieldDescription>
                  </FieldContent>
                  <Switch id="pt-enabled" checked={field.value} onCheckedChange={field.onChange} />
                </Field>
              )}
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <Field data-invalid={!!errors.momoPayCode}>
                <FieldLabel htmlFor="pt-code">{t('momoPayCode')}</FieldLabel>
                <Input id="pt-code" inputMode="numeric" placeholder="123456" {...register('momoPayCode')} />
                <FieldError errors={[errors.momoPayCode]} />
              </Field>
              <Field data-invalid={!!errors.momoNumber}>
                <FieldLabel htmlFor="pt-momo">{t('momoNumber')}</FieldLabel>
                <PhoneInput id="pt-momo" {...register('momoNumber')} />
                <FieldError errors={[errors.momoNumber]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="pt-momo-name">{t('registeredName')}</FieldLabel>
                <Input id="pt-momo-name" {...register('momoName')} />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
              <Field data-invalid={!!errors.airtelNumber}>
                <FieldLabel htmlFor="pt-airtel">{t('airtelNumber')}</FieldLabel>
                <PhoneInput id="pt-airtel" placeholder="734 123 456" {...register('airtelNumber')} />
                <FieldError errors={[errors.airtelNumber]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="pt-airtel-name">{t('registeredName')}</FieldLabel>
                <Input id="pt-airtel-name" {...register('airtelName')} />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field>
                <FieldLabel htmlFor="pt-bank">{t('bankName')}</FieldLabel>
                <Input id="pt-bank" placeholder="e.g. Bank of Kigali" {...register('bankName')} />
              </Field>
              <Field>
                <FieldLabel htmlFor="pt-account">{t('bankAccount')}</FieldLabel>
                <Input id="pt-account" {...register('bankAccount')} />
              </Field>
              <Field>
                <FieldLabel htmlFor="pt-account-name">{t('bankAccountName')}</FieldLabel>
                <Input id="pt-account-name" {...register('bankAccountName')} />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="pt-note">{t('note')}</FieldLabel>
              <Textarea id="pt-note" rows={2} placeholder={t('notePlaceholder')} {...register('note')} />
            </Field>
            {enabled && nothingToPayTo ? (
              <p className="text-caption font-semibold text-warning-soft-foreground">{t('needOne')}</p>
            ) : null}
            <FormError message={errors.root?.server?.message} />
            <div className="flex justify-end">
              <Button type="submit" loading={isSubmitting} disabled={!isDirty || (enabled && nothingToPayTo)}>
                {t('save')}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
