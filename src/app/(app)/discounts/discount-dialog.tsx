'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { MoneyInput } from '@/components/money-input';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useMe } from '@/features/auth/queries';
import { useSaveDiscount } from '@/features/discounts/queries';
import { usePlans } from '@/features/plans/queries';
import { applyServerErrors } from '@/lib/forms';
import {
  DISCOUNT_SCOPES,
  DISCOUNT_STATUSES,
  DISCOUNT_VALUE_TYPES,
  DURATION_UNITS,
  type Discount,
  discountSchema,
} from '@/shared';

// Create uses the shared schema; on edit the same fields plus status are sent.
const formSchema = discountSchema;
type FormIn = z.input<typeof formSchema> & { status?: Discount['status'] };
type FormOut = z.output<typeof formSchema>;

export function DiscountDialog({ discount: d, onClose }: { discount?: Discount; onClose: () => void }) {
  const t = useTranslations('discounts');
  const tf = useTranslations('discounts.form');
  const tp = useTranslations('plans');
  const tc = useTranslations('common');
  const currency = useMe().data?.tenant?.currency ?? 'RWF';
  const { data: plans } = usePlans();
  const save = useSaveDiscount();

  const {
    register,
    control,
    handleSubmit,
    getValues,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: d?.name ?? '',
      description: d?.description ?? '',
      scope: d?.scope ?? 'SUBSCRIPTION',
      valueType: d?.valueType ?? 'PERCENT',
      value: d?.value ?? 10,
      maxDiscountAmount: d?.maxDiscountAmount ?? null,
      minimumDurationValue: d?.minimumDurationValue ?? null,
      minimumDurationUnit: d?.minimumDurationUnit ?? null,
      minimumGroupSize: d?.minimumGroupSize ?? null,
      usageLimit: d?.usageLimit ?? null,
      validFrom: d?.validFrom ?? null,
      validUntil: d?.validUntil ?? null,
      combinable: d?.combinable ?? false,
      planIds: d?.plans.map((p) => p.id) ?? [],
      priceOptionIds: d?.priceOptions.map((o) => o.id) ?? [],
      status: d?.status ?? 'ACTIVE',
    },
  });
  const [valueType, scope] = useWatch({ control, name: ['valueType', 'scope'] });

  const submit = handleSubmit(async (values) => {
    try {
      // status isn't part of the create schema (so the resolver drops it); read it from the form
      await save.mutateAsync({ id: d?.id, body: d ? { ...values, status: getValues('status') } : values });
      toast.success(t('saved'));
      onClose();
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  const optionalNumber = { setValueAs: (v: unknown) => (v === '' || v === null ? null : Number(v)) };
  const dateField = { setValueAs: (v: unknown) => (v ? v : null) };

  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={d ? tf('editTitle', { name: d.name }) : tf('createTitle')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button loading={isSubmitting} onClick={() => void submit()}>
            {tf('save')}
          </Button>
        </>
      }
    >
      <form
        onSubmit={submit}
        noValidate
        className="-mx-1 overflow-x-hidden px-1 pb-1 md:max-h-[65dvh] md:overflow-y-auto"
      >
        <FieldGroup>
          <Field data-invalid={!!errors.name}>
            <FieldLabel htmlFor="d-name">{tf('name')}</FieldLabel>
            <Input id="d-name" {...register('name')} />
            <FieldError errors={[errors.name]} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              control={control}
              name="valueType"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="d-type">{tf('valueType')}</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="d-type" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DISCOUNT_VALUE_TYPES.map((v) => (
                        <SelectItem key={v} value={v}>
                          {t(`valueTypes.${v}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
            <Field data-invalid={!!errors.value}>
              <FieldLabel htmlFor="d-value">{tf('value')}</FieldLabel>
              {valueType === 'PERCENT' ? (
                <InputGroup>
                  <InputGroupInput
                    id="d-value"
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    {...register('value', { valueAsNumber: true })}
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupText>{tf('percent')}</InputGroupText>
                  </InputGroupAddon>
                </InputGroup>
              ) : (
                <Controller
                  control={control}
                  name="value"
                  render={({ field }) => (
                    <MoneyInput
                      id="d-value"
                      currency={currency}
                      value={field.value}
                      onChange={(v) => field.onChange(v ?? 0)}
                    />
                  )}
                />
              )}
              <FieldError errors={[errors.value]} />
            </Field>
          </div>

          {valueType === 'PERCENT' ? (
            <Field>
              <FieldLabel htmlFor="d-max">{tf('maxDiscount')}</FieldLabel>
              <Controller
                control={control}
                name="maxDiscountAmount"
                render={({ field }) => (
                  <MoneyInput id="d-max" currency={currency} value={field.value} onChange={field.onChange} />
                )}
              />
              <FieldDescription>{tf('maxDiscountHint')}</FieldDescription>
            </Field>
          ) : null}

          <Controller
            control={control}
            name="scope"
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="d-scope">{tf('scope')}</FieldLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="d-scope" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DISCOUNT_SCOPES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {t(`scopes.${s}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
          />

          {scope === 'PLAN' || scope === 'PRICE_OPTION' ? (
            <Controller
              control={control}
              name={scope === 'PLAN' ? 'planIds' : 'priceOptionIds'}
              render={({ field }) => {
                const value = (field.value ?? []) as string[];
                const toggle = (id: string, on: boolean) =>
                  field.onChange(on ? [...value, id] : value.filter((v) => v !== id));
                const error = scope === 'PLAN' ? errors.planIds : errors.priceOptionIds;
                return (
                  <Field data-invalid={!!error}>
                    <FieldLabel>{scope === 'PLAN' ? tf('plans') : tf('options')}</FieldLabel>
                    <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border p-2">
                      {plans?.map((plan) =>
                        scope === 'PLAN' ? (
                          <label
                            key={plan.id}
                            className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted"
                          >
                            <Checkbox
                              checked={value.includes(plan.id)}
                              onCheckedChange={(v) => toggle(plan.id, v === true)}
                            />
                            {plan.name}
                          </label>
                        ) : (
                          <div key={plan.id}>
                            <p className="px-2 pt-1 text-caption font-bold text-muted-foreground">
                              {plan.name}
                            </p>
                            {plan.options.map((o) => (
                              <label
                                key={o.id}
                                className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted"
                              >
                                <Checkbox
                                  checked={value.includes(o.id)}
                                  onCheckedChange={(v) => toggle(o.id, v === true)}
                                />
                                {o.label}
                              </label>
                            ))}
                          </div>
                        ),
                      )}
                    </div>
                    <FieldError errors={[error as { message?: string } | undefined]} />
                  </Field>
                );
              }}
            />
          ) : null}
          {scope === 'GROUP' ? (
            <Field>
              <FieldLabel htmlFor="d-group">{tf('minGroup')}</FieldLabel>
              <Input
                id="d-group"
                type="number"
                min={1}
                className="max-w-32"
                {...register('minimumGroupSize', optionalNumber)}
              />
            </Field>
          ) : null}

          <Field data-invalid={!!errors.minimumDurationUnit}>
            <FieldLabel htmlFor="d-min">{tf('minDuration')}</FieldLabel>
            <div className="flex gap-2">
              <Input
                id="d-min"
                type="number"
                min={1}
                className="w-24"
                {...register('minimumDurationValue', optionalNumber)}
              />
              <Controller
                control={control}
                name="minimumDurationUnit"
                render={({ field }) => (
                  <Select
                    value={field.value ?? 'none'}
                    onValueChange={(v) => field.onChange(v === 'none' ? null : v)}
                  >
                    <SelectTrigger className="w-36" aria-label={tf('minDuration')}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">—</SelectItem>
                      {DURATION_UNITS.map((u) => (
                        <SelectItem key={u} value={u}>
                          {tp(`units.${u}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <FieldDescription>{tf('minDurationHint')}</FieldDescription>
            <FieldError errors={[errors.minimumDurationUnit]} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="d-from">{tf('validFrom')}</FieldLabel>
              <Input id="d-from" type="date" {...register('validFrom', dateField)} />
            </Field>
            <Field data-invalid={!!errors.validUntil}>
              <FieldLabel htmlFor="d-until">{tf('validUntil')}</FieldLabel>
              <Input id="d-until" type="date" {...register('validUntil', dateField)} />
              <FieldError errors={[errors.validUntil]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="d-limit">{tf('usageLimit')}</FieldLabel>
              <Input id="d-limit" type="number" min={1} {...register('usageLimit', optionalNumber)} />
            </Field>
          </div>

          <Controller
            control={control}
            name="combinable"
            render={({ field }) => (
              <Field orientation="horizontal" data-invalid={!!errors.combinable}>
                <FieldContent>
                  <FieldLabel htmlFor="d-comb">{tf('combinable')}</FieldLabel>
                  <FieldError errors={[errors.combinable]} />
                </FieldContent>
                <Switch id="d-comb" checked={!!field.value} onCheckedChange={field.onChange} />
              </Field>
            )}
          />

          {d ? (
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="d-status">{tf('status')}</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="d-status" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DISCOUNT_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {t(`states.${s}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
          ) : null}

          <Field>
            <FieldLabel htmlFor="d-desc">{tf('description')}</FieldLabel>
            <Textarea id="d-desc" rows={2} {...register('description')} />
          </Field>
          <FormError message={errors.root?.server?.message} />
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  );
}
