'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { PayToFields } from '@/components/pay-to-fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Switch } from '@/components/ui/switch';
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
      momoPayCodeName: d?.momoPayCodeName ?? '',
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
            <PayToFields
              idPrefix="pt"
              audience="members"
              register={(name) => register(name)}
              error={(name) => errors[name]}
            />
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
