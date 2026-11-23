'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { MoneyInput } from '@/components/money-input';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useAddPriceOption, useUpdatePriceOption } from '@/features/plans/queries';
import { errorMessage } from '@/lib/api/errors';
import { applyServerErrors } from '@/lib/forms';
import { DURATION_UNITS, PRICING_KINDS, type Plan, type PriceOption, priceOptionSchema } from '@/shared';
import { HelpTip } from '@/components/help-tip';

type FormIn = z.input<typeof priceOptionSchema>;
type FormOut = z.output<typeof priceOptionSchema>;

/** Add a price option to a plan (e.g. "3 months", "Day pass", "10 visits"), or edit one. */
export function OptionDialog({
  plan,
  option,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: {
  plan: Plan;
  option?: PriceOption;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const t = useTranslations('plans');
  const th = useTranslations('help');
  const tc = useTranslations('common');
  const add = useAddPriceOption();
  const update = useUpdatePriceOption();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = onOpenChange ?? setUncontrolledOpen;
  const currency = option?.currency ?? plan.options[0]?.currency ?? 'RWF';

  const defaults = (): FormIn => ({
    label: option?.label ?? '',
    pricingKind: option?.pricingKind ?? 'PERIOD',
    durationValue: option?.durationValue ?? 1,
    durationUnit: option?.durationUnit ?? 'MONTH',
    visitLimit: option?.visitLimit ?? null,
    validityDays: option?.validityDays ?? null,
    basePrice: option?.basePrice ?? 0,
    salePrice: option?.salePrice ?? null,
    isDefault: option?.isDefault ?? false,
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(priceOptionSchema),
    defaultValues: defaults(),
  });
  const kind = useWatch({ control, name: 'pricingKind' });

  const submit = handleSubmit(async (values) => {
    // only the fields that matter for this kind
    const body = {
      ...values,
      durationValue: values.pricingKind === 'PERIOD' ? values.durationValue : null,
      durationUnit: values.pricingKind === 'PERIOD' ? values.durationUnit : null,
      visitLimit: values.pricingKind === 'VISIT_PACK' ? values.visitLimit : null,
      validityDays: values.pricingKind === 'VISIT_PACK' ? values.validityDays : null,
    };
    try {
      if (option) await update.mutateAsync({ planId: plan.id, optionId: option.id, body });
      else await add.mutateAsync({ planId: plan.id, body });
      toast.success(option ? t('optionForm.saved') : t('optionForm.added'));
      setOpen(false);
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  const numberField = (name: 'durationValue' | 'visitLimit' | 'validityDays', label: string) => (
    <Field data-invalid={!!errors[name]}>
      <FieldLabel htmlFor={`opt-${name}`}>{label}</FieldLabel>
      <Input
        id={`opt-${name}`}
        type="number"
        inputMode="numeric"
        min={1}
        {...register(name, { setValueAs: (v) => (v === '' || v === null ? null : Number(v)) })}
      />
      <FieldError errors={[errors[name]]} />
    </Field>
  );

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        if (next) reset(defaults());
        setOpen(next);
      }}
      trigger={trigger}
      title={option ? t('optionForm.editTitle', { label: option.label }) : t('optionForm.addTitle')}
      description={plan.name}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button loading={isSubmitting} onClick={() => void submit()}>
            {option ? t('optionForm.save') : t('optionForm.add')}
          </Button>
        </>
      }
    >
      <form
        onSubmit={submit}
        noValidate
        className="-mx-1 overflow-x-hidden px-1 pb-1 md:max-h-[60dvh] md:overflow-y-auto"
      >
        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
            <Field data-invalid={!!errors.label}>
              <FieldLabel htmlFor="opt-label">{t('optionForm.label')}</FieldLabel>
              <Input id="opt-label" placeholder={t('optionForm.labelPlaceholder')} {...register('label')} />
              <FieldError errors={[errors.label]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="opt-kind" className="flex items-center gap-1">
                {t('optionForm.kind')} <HelpTip>{th('plans.pricingKind')}</HelpTip>
              </FieldLabel>
              <Controller
                control={control}
                name="pricingKind"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="opt-kind" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PRICING_KINDS.map((k) => (
                        <SelectItem key={k} value={k}>
                          {t(`kinds.${k}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
          </div>

          {kind === 'PERIOD' ? (
            <div className="grid grid-cols-2 gap-4">
              {numberField('durationValue', t('form.duration'))}
              <Field data-invalid={!!errors.durationUnit}>
                <FieldLabel htmlFor="opt-unit">{t('form.durationUnit')}</FieldLabel>
                <Controller
                  control={control}
                  name="durationUnit"
                  render={({ field }) => (
                    <Select value={field.value ?? 'MONTH'} onValueChange={field.onChange}>
                      <SelectTrigger id="opt-unit" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DURATION_UNITS.map((u) => (
                          <SelectItem key={u} value={u}>
                            {t(`units.${u}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError errors={[errors.durationUnit]} />
              </Field>
            </div>
          ) : null}
          {kind === 'VISIT_PACK' ? (
            <div className="grid grid-cols-2 gap-4">
              {numberField('visitLimit', t('optionForm.visitLimit'))}
              {numberField('validityDays', t('optionForm.validityDays'))}
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-4">
            <Field data-invalid={!!errors.basePrice}>
              <FieldLabel htmlFor="opt-base">{t('optionForm.basePrice')}</FieldLabel>
              <Controller
                control={control}
                name="basePrice"
                render={({ field }) => (
                  <MoneyInput
                    id="opt-base"
                    currency={currency}
                    value={field.value}
                    onChange={(v) => field.onChange(v ?? 0)}
                  />
                )}
              />
              <FieldError errors={[errors.basePrice]} />
            </Field>
            <Field data-invalid={!!errors.salePrice}>
              <FieldLabel htmlFor="opt-sale" className="flex items-center gap-1">
                {t('optionForm.salePrice')}
              </FieldLabel>
              <Controller
                control={control}
                name="salePrice"
                render={({ field }) => (
                  <MoneyInput
                    id="opt-sale"
                    currency={currency}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
              <FieldDescription>{t('optionForm.salePriceHint')}</FieldDescription>
              <FieldError errors={[errors.salePrice]} />
            </Field>
          </div>
          <Controller
            control={control}
            name="isDefault"
            render={({ field }) => (
              <Field orientation="horizontal">
                <FieldContent>
                  <FieldLabel htmlFor="opt-default">{t('optionForm.isDefault')}</FieldLabel>
                </FieldContent>
                <Switch id="opt-default" checked={!!field.value} onCheckedChange={field.onChange} />
              </Field>
            )}
          />
          <FormError message={errors.root?.server?.message} />
          {option ? <RemoveOption plan={plan} option={option} onRemoved={() => setOpen(false)} /> : null}
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  );
}

/**
 * Take an option off sale (archived, not deleted): it can't be sold any more, memberships already
 * sold with it keep working, and it can be put back. The default option has to hand that role to
 * another one first; a plan's only option can't go (archive the plan instead).
 */
function RemoveOption({
  plan,
  option,
  onRemoved,
}: {
  plan: Plan;
  option: PriceOption;
  onRemoved: () => void;
}) {
  const t = useTranslations('plans.optionForm');
  const update = useUpdatePriceOption();
  const [confirming, setConfirming] = useState(false);
  const others = plan.options.filter((o) => o.status === 'ACTIVE' && o.id !== option.id).length;
  const setStatus = (status: 'ACTIVE' | 'ARCHIVED') =>
    update.mutateAsync({ planId: plan.id, optionId: option.id, body: { status } });

  if (!others || option.isDefault)
    return (
      <p className="border-t pt-4 text-caption text-muted-foreground">
        {!others ? t('onlyOption') : t('defaultCantRemove')}
      </p>
    );
  if (!confirming)
    return (
      <div className="border-t pt-4">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="-ml-2 text-destructive-soft-foreground hover:bg-destructive-soft hover:text-destructive-soft-foreground"
          onClick={() => setConfirming(true)}
        >
          <Trash2 data-icon="inline-start" /> {t('remove')}
        </Button>
      </div>
    );
  return (
    <div className="space-y-3 rounded-xl border border-destructive/30 bg-destructive-soft/50 p-3">
      <p className="text-sm">{t('removeConfirm', { label: option.label })}</p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="destructive"
          loading={update.isPending}
          onClick={async () => {
            try {
              await setStatus('ARCHIVED');
              onRemoved();
              toast.success(t('removed', { label: option.label }), {
                action: {
                  label: t('undo'),
                  onClick: () => void setStatus('ACTIVE').catch((e: unknown) => toast.error(errorMessage(e))),
                },
              });
            } catch (e) {
              toast.error(errorMessage(e));
            }
          }}
        >
          {t('removeYes')}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => setConfirming(false)}>
          {t('keep')}
        </Button>
      </div>
    </div>
  );
}
