'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { MoneyInput } from '@/components/money-input';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useMe } from '@/features/auth/queries';
import { useBranches } from '@/features/branches/queries';
import { useSaveEquipment } from '@/features/equipment/queries';
import { applyServerErrors } from '@/lib/forms';
import { type EquipmentItem, equipmentSchema } from '@/shared';

type FormIn = z.input<typeof equipmentSchema>;
type FormOut = z.output<typeof equipmentSchema>;

const intOrNull = (v: unknown) => (v === '' || v === null || v === undefined ? null : Number(v));

/** Register a machine (or anything worth looking after), or edit one. */
export function EquipmentDialog({
  item,
  categories,
  onClose,
}: {
  item?: EquipmentItem;
  categories: string[];
  onClose: () => void;
}) {
  const t = useTranslations('equipment.form');
  const tc = useTranslations('common');
  const router = useRouter();
  const { data: me } = useMe();
  const currency = me?.tenant?.currency ?? 'RWF';
  const { data: branches = [] } = useBranches();
  const save = useSaveEquipment();

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(equipmentSchema),
    defaultValues: {
      name: item?.name ?? '',
      category: item?.category ?? '',
      brand: item?.brand ?? '',
      model: item?.model ?? '',
      serialNumber: item?.serialNumber ?? '',
      branchId: item?.branch?.id ?? null,
      purchaseDate: item?.purchaseDate ?? '',
      purchaseCost: item?.purchaseCost ?? null,
      warrantyExpiresOn: item?.warrantyExpiresOn ?? '',
      serviceIntervalDays: item?.serviceIntervalDays ?? null,
      nextServiceDue: item?.nextServiceDue ?? '',
      notes: item?.notes ?? '',
    },
  });

  const submit = handleSubmit(async (values) => {
    try {
      const saved = await save.mutateAsync({ id: item?.id, body: values });
      toast.success(t('saved', { name: saved.name }));
      onClose();
      if (!item) router.push(`/equipment/${saved.id}`);
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={item ? t('editTitle', { name: item.name }) : t('createTitle')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button loading={isSubmitting} onClick={() => void submit()}>
            {t('save')}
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
          <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="q-name">{t('name')}</FieldLabel>
              <Input id="q-name" placeholder={t('namePlaceholder')} {...register('name')} />
              <FieldError errors={[errors.name]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="q-cat">{t('category')}</FieldLabel>
              <Input
                id="q-cat"
                list="q-categories"
                placeholder={t('categoryPlaceholder')}
                {...register('category')}
              />
              <datalist id="q-categories">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="q-brand">{t('brand')}</FieldLabel>
              <Input id="q-brand" {...register('brand')} />
            </Field>
            <Field>
              <FieldLabel htmlFor="q-model">{t('model')}</FieldLabel>
              <Input id="q-model" {...register('model')} />
            </Field>
            <Field>
              <FieldLabel htmlFor="q-serial">{t('serial')}</FieldLabel>
              <Input id="q-serial" {...register('serialNumber')} />
            </Field>
          </div>
          {branches.length > 1 ? (
            <Controller
              control={control}
              name="branchId"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="q-branch">{t('branch')}</FieldLabel>
                  <Select
                    value={field.value ?? 'auto'}
                    onValueChange={(v) => field.onChange(v === 'auto' ? null : v)}
                  >
                    <SelectTrigger id="q-branch" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto">{item ? t('noBranch') : t('defaultBranch')}</SelectItem>
                      {branches.map((b) => (
                        <SelectItem key={b.id} value={b.id}>
                          {b.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
          ) : null}

          <p className="overline">{t('serviceTitle')}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={!!errors.serviceIntervalDays}>
              <FieldLabel htmlFor="q-interval">{t('interval')}</FieldLabel>
              <InputGroup>
                <InputGroupInput
                  id="q-interval"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  placeholder={t('noSchedule')}
                  {...register('serviceIntervalDays', { setValueAs: intOrNull })}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupText>{t('days')}</InputGroupText>
                </InputGroupAddon>
              </InputGroup>
              <FieldDescription>{t('intervalHint')}</FieldDescription>
              <FieldError errors={[errors.serviceIntervalDays]} />
            </Field>
            <Field data-invalid={!!errors.nextServiceDue}>
              <FieldLabel htmlFor="q-next">{t('nextDue')}</FieldLabel>
              <Input id="q-next" type="date" {...register('nextServiceDue')} />
              <FieldDescription>{t('nextDueHint')}</FieldDescription>
              <FieldError errors={[errors.nextServiceDue]} />
            </Field>
          </div>

          <p className="overline">{t('purchaseTitle')}</p>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field data-invalid={!!errors.purchaseDate}>
              <FieldLabel htmlFor="q-bought">{t('purchaseDate')}</FieldLabel>
              <Input id="q-bought" type="date" {...register('purchaseDate')} />
              <FieldError errors={[errors.purchaseDate]} />
            </Field>
            <Controller
              control={control}
              name="purchaseCost"
              render={({ field }) => (
                <Field data-invalid={!!errors.purchaseCost}>
                  <FieldLabel htmlFor="q-cost">{t('purchaseCost')}</FieldLabel>
                  <MoneyInput id="q-cost" currency={currency} value={field.value} onChange={field.onChange} />
                  <FieldError errors={[errors.purchaseCost]} />
                </Field>
              )}
            />
            <Field data-invalid={!!errors.warrantyExpiresOn}>
              <FieldLabel htmlFor="q-warranty">{t('warranty')}</FieldLabel>
              <Input id="q-warranty" type="date" {...register('warrantyExpiresOn')} />
              <FieldError errors={[errors.warrantyExpiresOn]} />
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="q-notes">{t('notes')}</FieldLabel>
            <Textarea id="q-notes" rows={2} {...register('notes')} />
          </Field>
          <FormError message={errors.root?.server?.message} />
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  );
}
