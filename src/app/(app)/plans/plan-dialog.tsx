'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { MoneyInput } from '@/components/money-input';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldContent, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { TagInput } from '@/components/tag-input';
import { Textarea } from '@/components/ui/textarea';
import { useMe } from '@/features/auth/queries';
import { useCreatePlan, usePlans, useUpdatePlan } from '@/features/plans/queries';
import { applyServerErrors } from '@/lib/forms';
import { DURATION_UNITS, type Plan, planSchema } from '@/shared';
import { HelpTip } from '@/components/help-tip';

// Benefits are typed one per line; the shared schema wants an array.
const formSchema = planSchema.omit({ status: true });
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
  // what this gym already offers in its plans (most used first), then common ones
  const { data: plans = [] } = usePlans(true);
  const used = new Map<string, { label: string; n: number }>();
  for (const p of plans)
    for (const b of p.benefits) {
      const k = b.toLowerCase();
      used.set(k, { label: used.get(k)?.label ?? b, n: (used.get(k)?.n ?? 0) + 1 });
    }
  const yours = [...used.values()].sort((a, b) => b.n - a.n).map((u) => u.label);
  const common = (t.raw('form.commonBenefits') as string[]).filter((c) => !used.has(c.toLowerCase()));
  const benefitSuggestions = [
    { title: t('form.yourBenefits'), items: yours },
    { title: t('form.commonBenefitsTitle'), items: common },
  ];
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
    benefits: plan?.benefits ?? [],
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({ resolver: zodResolver(formSchema), defaultValues: defaults() });

  const submit = handleSubmit(async (body) => {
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
          <Controller
            control={control}
            name="benefits"
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="plan-benefits">{t('form.benefits')}</FieldLabel>
                <TagInput
                  id="plan-benefits"
                  value={field.value ?? []}
                  onChange={field.onChange}
                  max={30}
                  placeholder={t('form.benefitsPlaceholder')}
                  removeLabel={(b) => t('form.removeBenefit', { benefit: b })}
                  suggestions={benefitSuggestions}
                />
              </Field>
            )}
          />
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
