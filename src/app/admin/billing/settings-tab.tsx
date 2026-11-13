'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { type Control, Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { HelpTip } from '@/components/help-tip';
import { PhoneInput } from '@/components/phone-input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  useAdminSaasMutations,
  useAdminSaasPlans,
  useAdminSaasSettings,
} from '@/features/saas-admin/queries';
import { formatPhone } from '@/lib/format';
import { applyServerErrors } from '@/lib/forms';
import {
  SAAS_AREAS,
  SAAS_RESTRICTED_STATUSES,
  type SaasArea,
  type SaasSettingsInfo,
  saasSettingsSchema,
} from '@/shared';

import { ModeCard } from './mode-card';

type Values = z.input<typeof saasSettingsSchema>;

export function SettingsTab() {
  const { data } = useAdminSaasSettings();
  if (!data) return <Skeleton className="h-96 rounded-2xl" />;
  return (
    <div className="space-y-6">
      <ModeCard settings={data} />
      <SettingsForm settings={data} />
    </div>
  );
}

function SettingsForm({ settings }: { settings: SaasSettingsInfo }) {
  const t = useTranslations('admin.settings');
  const tp = useTranslations('settings.payTo');
  const th = useTranslations('help.admin');
  const plans = useAdminSaasPlans();
  const { saveSettings } = useAdminSaasMutations();
  const p = settings.payTo;
  const { register, control, handleSubmit, setError, formState } = useForm<Values>({
    resolver: zodResolver(saasSettingsSchema),
    defaultValues: {
      trialDays: settings.trialDays,
      trialPlanCode: settings.trialPlanCode,
      graceDays: settings.graceDays,
      invoiceDaysBefore: settings.invoiceDaysBefore,
      vatRate: settings.vatRate,
      autoEndAfterDays: settings.autoEndAfterDays,
      restrictions: settings.restrictions,
      payTo: {
        momoPayCode: p.momoPayCode ?? '',
        momoNumber: p.momoNumber ? formatPhone(p.momoNumber) : '',
        momoName: p.momoName ?? '',
        airtelNumber: p.airtelNumber ? formatPhone(p.airtelNumber) : '',
        airtelName: p.airtelName ?? '',
        bankName: p.bankName ?? '',
        bankAccount: p.bankAccount ?? '',
        bankAccountName: p.bankAccountName ?? '',
        note: p.note ?? '',
      },
    },
  });
  const { errors, isSubmitting } = formState;
  const onSubmit = handleSubmit(async (v) => {
    try {
      await saveSettings.mutateAsync(v);
      toast.success(t('saved'));
    } catch (e) {
      applyServerErrors(e, setError);
    }
  });
  const num = (
    name: 'trialDays' | 'graceDays' | 'invoiceDaysBefore' | 'vatRate' | 'autoEndAfterDays',
    label: string,
    hint: string,
    help?: string,
  ) => (
    <Field data-invalid={!!errors[name]}>
      <FieldLabel htmlFor={name} className="flex items-center gap-1">
        {label}
        {help ? <HelpTip>{help}</HelpTip> : null}
      </FieldLabel>
      <Input
        id={name}
        type="number"
        min={0}
        step={name === 'vatRate' ? '0.5' : '1'}
        className="w-32"
        {...register(name, { valueAsNumber: true })}
      />
      <FieldDescription>{hint}</FieldDescription>
      <FieldError errors={[errors[name]]} />
    </Field>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t('rules')}</CardTitle>
        </CardHeader>
        <CardContent>
          <FieldGroup className="grid gap-4 sm:grid-cols-2">
            {num('trialDays', t('trialDays'), t('trialDaysHint'))}
            <Controller
              control={control}
              name="trialPlanCode"
              render={({ field }) => (
                <Field>
                  <FieldLabel className="flex items-center gap-1">{t('trialPlan')}</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-48">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(plans.data ?? []).map((pl) => (
                        <SelectItem key={pl.id} value={pl.code}>
                          {pl.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
            {num('graceDays', t('graceDays'), t('graceDaysHint'))}
            {num('autoEndAfterDays', t('autoEnd'), t('autoEndHint'), th('autoEnd'))}
            {num('invoiceDaysBefore', t('invoiceDaysBefore'), t('invoiceDaysBeforeHint'))}
            {num('vatRate', t('vatRate'), t('vatRateHint'))}
          </FieldGroup>
        </CardContent>
      </Card>
      <RestrictionsCard control={control} />
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-1">{t('payTo')}</CardTitle>
          <CardDescription>{t('payToBody')}</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="pt-code">{tp('momoPayCode')}</FieldLabel>
              <Input id="pt-code" inputMode="numeric" {...register('payTo.momoPayCode')} />
            </Field>
            <Field data-invalid={!!errors.payTo?.momoNumber}>
              <FieldLabel htmlFor="pt-momo">{tp('momoNumber')}</FieldLabel>
              <PhoneInput id="pt-momo" {...register('payTo.momoNumber')} />
              <FieldError errors={[errors.payTo?.momoNumber]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="pt-momo-name">{tp('registeredName')}</FieldLabel>
              <Input id="pt-momo-name" {...register('payTo.momoName')} />
            </Field>
            <Field data-invalid={!!errors.payTo?.airtelNumber}>
              <FieldLabel htmlFor="pt-airtel">{tp('airtelNumber')}</FieldLabel>
              <PhoneInput id="pt-airtel" placeholder="734 123 456" {...register('payTo.airtelNumber')} />
              <FieldError errors={[errors.payTo?.airtelNumber]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="pt-bank">{tp('bankName')}</FieldLabel>
              <Input id="pt-bank" {...register('payTo.bankName')} />
            </Field>
            <Field>
              <FieldLabel htmlFor="pt-acct">{tp('bankAccount')}</FieldLabel>
              <Input id="pt-acct" {...register('payTo.bankAccount')} />
            </Field>
            <Field>
              <FieldLabel htmlFor="pt-acct-name">{tp('bankAccountName')}</FieldLabel>
              <Input id="pt-acct-name" {...register('payTo.bankAccountName')} />
            </Field>
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="pt-note">{tp('note')}</FieldLabel>
              <Textarea id="pt-note" rows={2} {...register('payTo.note')} />
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>
      <FormError message={errors.root?.server?.message} />
      <Button type="submit" loading={isSubmitting}>
        {t('save')}
      </Button>
    </form>
  );
}

/** Which areas pause for late, unpaid and ended gyms: areas as rows, statuses as checkbox columns. */
function RestrictionsCard({ control }: { control: Control<Values> }) {
  const t = useTranslations('admin.restrictions');
  const ta = useTranslations('plan.areas');
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-1">{t('title')}</CardTitle>
        <CardDescription>{t('body')}</CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full text-body">
          <thead>
            <tr className="text-left text-caption text-muted-foreground">
              <th className="py-2 pr-4 font-semibold">{t('area')}</th>
              {SAAS_RESTRICTED_STATUSES.map((st) => (
                <th key={st} className="px-2 py-2 text-center font-semibold">
                  <span className="inline-flex items-center gap-1">
                    {t(`columns.${st}`)} <HelpTip>{t(`columnHelp.${st}`)}</HelpTip>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {SAAS_AREAS.map((area) => (
              <tr key={area}>
                <td className="py-2 pr-4">
                  <span className="inline-flex items-center gap-1">{ta(area)}</span>
                </td>
                {SAAS_RESTRICTED_STATUSES.map((st) => (
                  <td key={st} className="px-2 py-2 text-center">
                    <Controller
                      control={control}
                      name={`restrictions.${st}`}
                      render={({ field }) => {
                        const list = (field.value ?? []) as SaasArea[];
                        return (
                          <Checkbox
                            aria-label={`${ta(area)} · ${t(`columns.${st}`)}`}
                            checked={list.includes(area)}
                            onCheckedChange={(c) =>
                              field.onChange(c ? [...list, area] : list.filter((a) => a !== area))
                            }
                          />
                        );
                      }}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-caption text-muted-foreground">{t('always')}</p>
      </CardContent>
    </Card>
  );
}
