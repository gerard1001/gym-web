'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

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
import { Textarea } from '@/components/ui/textarea';
import { useMe } from '@/features/auth/queries';
import { useCreatePlan, useUpdatePlan } from '@/features/plans/queries';
import { applyServerErrors } from '@/lib/forms';
import { DURATION_UNITS, type Plan, planSchema } from '@/shared';
import { HelpTip } from '@/components/help-tip';

// Benefits are typed one per line; the shared schema wants an array.
const formSchema = planSchema.omit({ benefits: true, status: true }).extend({ benefitsText: z.string() });
type FormIn = z.input<typeof formSchema>;
type FormOut = z.output<typeof formSchema>;

/** Create a plan, or edit one (`plan`). Price and duration edit the plan's default option. */
export function PlanDialog({
  plan,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: {
  plan?: Plan;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const t = useTranslations('plans');
  const th = useTranslations('help');
  const tc = useTranslations('common');
  const currency = useMe().data?.tenant?.currency ?? 'RWF';
  const create = useCreatePlan();
  const update = useUpdatePlan();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = onOpenChange ?? setUncontrolledOpen;

  const defaults = (): FormIn => ({
    name: plan?.name ?? '',
    description: plan?.description ?? '',
    price: plan?.price ?? 0,
    durationValue: plan?.durationValue ?? 1,
    durationUnit: plan?.durationUnit ?? 'MONTH',
    restrictions: plan?.restrictions ?? '',
    isPublic: plan?.isPublic ?? true,
    benefitsText: plan?.benefits.join('\n') ?? '',
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({ resolver: zodResolver(formSchema), defaultValues: defaults() });

  const submit = handleSubmit(async ({ benefitsText, ...values }) => {
    const body = {
      ...values,
      benefits: benefitsText
        .split('\n')
        .map((b) => b.trim())
        .filter(Boolean),
    };
    try {
      if (plan) await update.mutateAsync({ id: plan.id, body });
      else await create.mutateAsync(body);
      toast.success(plan ? t('form.saved') : t('form.created'));
      setOpen(false);
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        if (next) reset(defaults());
        setOpen(next);
      }}
      trigger={trigger}
      title={plan ? t('form.editTitle', { name: plan.name }) : t('form.createTitle')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button loading={isSubmitting} onClick={() => void submit()}>
            {plan ? t('form.submitEdit') : t('form.submitCreate')}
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
          <Field data-invalid={!!errors.name}>
            <FieldLabel htmlFor="plan-name">{t('form.name')}</FieldLabel>
            <Input id="plan-name" placeholder={t('form.namePlaceholder')} {...register('name')} />
            <FieldError errors={[errors.name]} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-[1fr_6rem_8rem]">
            <Field data-invalid={!!errors.price}>
              <FieldLabel htmlFor="plan-price">{t('form.price')}</FieldLabel>
              <Controller
                control={control}
                name="price"
                render={({ field }) => (
                  <MoneyInput
                    id="plan-price"
                    currency={currency}
                    value={field.value}
                    onChange={(v) => field.onChange(v ?? 0)}
                  />
                )}
              />
              <FieldError errors={[errors.price]} />
            </Field>
            <Field data-invalid={!!errors.durationValue}>
              <FieldLabel htmlFor="plan-duration">{t('form.duration')}</FieldLabel>
              <Input
                id="plan-duration"
                type="number"
                inputMode="numeric"
                min={1}
                {...register('durationValue', { valueAsNumber: true })}
              />
              <FieldError errors={[errors.durationValue]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="plan-unit">{t('form.durationUnit')}</FieldLabel>
              <Controller
                control={control}
                name="durationUnit"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="plan-unit" className="w-full">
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
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="plan-description">{t('form.description')}</FieldLabel>
            <Textarea id="plan-description" rows={2} {...register('description')} />
          </Field>
          <Field>
            <FieldLabel htmlFor="plan-benefits">{t('form.benefits')}</FieldLabel>
            <Textarea id="plan-benefits" rows={3} {...register('benefitsText')} />
            <FieldDescription>{t('form.benefitsHint')}</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="plan-restrictions">{t('form.restrictions')}</FieldLabel>
            <Input
              id="plan-restrictions"
              placeholder={t('form.restrictionsPlaceholder')}
              {...register('restrictions')}
            />
          </Field>
          <Controller
            control={control}
            name="isPublic"
            render={({ field }) => (
              <Field orientation="horizontal">
                <FieldContent>
                  <FieldLabel htmlFor="plan-public" className="flex items-center gap-1">
                    {t('form.isPublic')} <HelpTip>{th('plans.public')}</HelpTip>
                  </FieldLabel>
                </FieldContent>
                <Switch id="plan-public" checked={!!field.value} onCheckedChange={field.onChange} />
              </Field>
            )}
          />
          <FormError message={errors.root?.server?.message} />
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  );
}
