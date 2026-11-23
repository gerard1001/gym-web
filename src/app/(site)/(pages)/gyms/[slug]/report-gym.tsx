'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Flag } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { useReportGym } from '@/features/public/queries';
import { applyServerErrors } from '@/lib/forms';
import { LISTING_REPORT_REASONS, reportListingSchema } from '@/shared';

type In = z.input<typeof reportListingSchema>;
type Out = z.output<typeof reportListingSchema>;

/**
 * "Report this gym": a visitor tells GymPin the page is fake, closed, wrong or offensive. Listing
 * is free, so this is how fake gyms get noticed; GymPin reviews it and can take the gym down.
 */
export function ReportGym({ slug }: { slug: string }) {
  const t = useTranslations('site.gym.reportGym');
  const tc = useTranslations('common');
  const report = useReportGym(slug);
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const form = useForm<In, unknown, Out>({
    resolver: zodResolver(reportListingSchema),
    defaultValues: { reason: undefined, details: '', contact: '' },
  });
  const {
    control,
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = form;
  const reason = useWatch({ control, name: 'reason' });

  const submit = handleSubmit(async (body) => {
    try {
      await report.mutateAsync(body);
      setOpen(false);
      setSent(true);
      reset();
    } catch (e) {
      applyServerErrors(e, setError);
    }
  });

  if (sent) return <p className="text-caption text-muted-foreground">{t('thanks')}</p>;
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <button
          type="button"
          className="inline-flex items-center gap-1.5 text-caption text-muted-foreground hover:text-foreground"
        >
          <Flag className="size-3.5" aria-hidden /> {t('link')}
        </button>
      }
      title={t('title')}
      description={t('body')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button type="submit" form="report-gym" loading={isSubmitting}>
            {t('send')}
          </Button>
        </>
      }
    >
      <form id="report-gym" onSubmit={submit} noValidate className="space-y-4">
        <Field data-invalid={!!errors.reason}>
          <FieldLabel>{t('reasonLabel')}</FieldLabel>
          <Controller
            control={control}
            name="reason"
            render={({ field }) => (
              <RadioGroup value={field.value ?? ''} onValueChange={field.onChange} className="gap-2.5">
                {LISTING_REPORT_REASONS.map((r) => (
                  <label key={r} className="flex items-center gap-2.5 text-sm">
                    <RadioGroupItem value={r} />
                    {t(`reasons.${r}`)}
                  </label>
                ))}
              </RadioGroup>
            )}
          />
          <FieldError errors={[errors.reason?.message ? { message: t('pickReason') } : undefined]} />
        </Field>
        <Field data-invalid={!!errors.details}>
          <FieldLabel htmlFor="report-details">
            {reason === 'OTHER' ? t('detailsRequired') : t('details')}
          </FieldLabel>
          <Textarea id="report-details" rows={3} maxLength={500} {...register('details')} />
          <FieldError errors={[errors.details]} />
        </Field>
        <Field data-invalid={!!errors.contact}>
          <FieldLabel htmlFor="report-contact">{t('contact')}</FieldLabel>
          <Input
            id="report-contact"
            maxLength={120}
            placeholder={t('contactPlaceholder')}
            {...register('contact')}
          />
          <FieldError errors={[errors.contact]} />
        </Field>
        <FormError message={errors.root?.server?.message} />
      </form>
    </ResponsiveDialog>
  );
}
