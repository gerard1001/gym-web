'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Camera, ChevronDown, ImageUp, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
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
import { useEquipmentList, useSaveEquipment, useUploadEquipmentPhoto } from '@/features/equipment/queries';
import { applyServerErrors } from '@/lib/forms';
import { cn } from '@/lib/utils';
import { type EquipmentItem, equipmentSchema } from '@/shared';

type FormIn = z.input<typeof equipmentSchema>;
type FormOut = z.output<typeof equipmentSchema>;

const intOrNull = (v: unknown) => (v === '' || v === null || v === undefined ? null : Number(v));

/**
 * Register a machine (or anything worth looking after), or edit one. A new one can have its photo
 * taken right here. `quick` (the + menu): photo and name first, the rest folded under "More
 * details", and you stay where you were after saving.
 */
export function EquipmentDialog({
  item,
  categories: given,
  quick = false,
  onClose,
}: {
  item?: EquipmentItem;
  /** Categories in use, for suggestions; fetched when not given. */
  categories?: string[];
  quick?: boolean;
  onClose: () => void;
}) {
  const t = useTranslations('equipment.form');
  const tc = useTranslations('common');
  const router = useRouter();
  const { data: me } = useMe();
  const currency = me?.tenant?.currency ?? 'RWF';
  const { data: branches = [] } = useBranches();
  const save = useSaveEquipment();
  const upload = useUploadEquipmentPhoto();
  const [more, setMore] = useState(!quick);
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  // free the preview when it changes or the dialog closes
  useEffect(() => () => (photo ? URL.revokeObjectURL(photo.url) : undefined), [photo]);
  const list = useEquipmentList({ status: 'all' }, !given && more);
  const categories = given ?? list.data?.categories ?? [];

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
      let photoFailed = false;
      if (photo && !item) {
        try {
          await upload.mutateAsync({ id: saved.id, file: photo.file });
        } catch {
          photoFailed = true;
        }
      }
      const open = { label: t('open'), onClick: () => router.push(`/equipment/${saved.id}`) };
      if (photoFailed) toast.warning(t('photoFailed', { name: saved.name }), { action: open });
      else toast.success(t('saved', { name: saved.name }), quick ? { action: open } : undefined);
      onClose();
      if (!item && !quick) router.push(`/equipment/${saved.id}`);
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={item ? t('editTitle', { name: item.name }) : t('createTitle')}
      description={quick ? t('quickBody') : undefined}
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
          {item ? null : (
            <PhotoPicker
              photo={photo}
              onPick={(file) => setPhoto({ file, url: URL.createObjectURL(file) })}
              onClear={() => setPhoto(null)}
            />
          )}
          <Field data-invalid={!!errors.name}>
            <FieldLabel htmlFor="q-name">{t('name')}</FieldLabel>
            <Input id="q-name" placeholder={t('namePlaceholder')} {...register('name')} />
            <FieldError errors={[errors.name]} />
          </Field>
          {quick ? (
            <button
              type="button"
              aria-expanded={more}
              onClick={() => setMore((m) => !m)}
              className="flex w-full items-center justify-between rounded-lg border border-dashed px-3 py-2.5 text-sm font-semibold text-muted-foreground hover:border-foreground/30 hover:text-foreground"
            >
              {more ? t('lessDetails') : t('moreDetails')}
              <ChevronDown className={cn('size-4 transition-transform', more && 'rotate-180')} aria-hidden />
            </button>
          ) : null}
          {more ? (
            <>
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
                      <MoneyInput
                        id="q-cost"
                        currency={currency}
                        value={field.value}
                        onChange={field.onChange}
                      />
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
            </>
          ) : null}
          <FormError message={errors.root?.server?.message} />
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  );
}

/**
 * The photo of a new item: on a phone the big button opens the camera straight away; "or choose
 * one" picks from the gallery (or a file on a computer).
 */
function PhotoPicker({
  photo,
  onPick,
  onClear,
}: {
  photo: { file: File; url: string } | null;
  onPick: (file: File) => void;
  onClear: () => void;
}) {
  const t = useTranslations('equipment.form');
  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onPick(file);
    e.target.value = '';
  };
  if (photo)
    return (
      <div className="relative overflow-hidden rounded-xl border bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element -- a local preview (blob URL) */}
        <img src={photo.url} alt="" className="h-48 w-full object-cover sm:h-56" />
        <div className="absolute right-2 bottom-2 flex gap-2">
          <Button asChild size="sm" variant="outline" className="bg-card">
            <label>
              <Camera data-icon="inline-start" /> {t('retake')}
              <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={pick} />
            </label>
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="outline"
            className="bg-card"
            aria-label={t('removePhoto')}
            onClick={onClear}
          >
            <X />
          </Button>
        </div>
      </div>
    );
  return (
    <div className="space-y-1.5">
      <label className="flex h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed bg-muted/40 text-muted-foreground transition-colors focus-within:ring-3 focus-within:ring-ring/50 hover:border-foreground/30 hover:text-foreground">
        <Camera className="size-7" aria-hidden />
        <span className="text-sm font-semibold">{t('takePhoto')}</span>
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={pick} />
      </label>
      <label className="inline-flex cursor-pointer items-center gap-1.5 text-caption font-semibold text-link hover:underline">
        <ImageUp className="size-3.5" aria-hidden /> {t('choosePhoto')}
        <input type="file" accept="image/*" className="sr-only" onChange={pick} />
      </label>
    </div>
  );
}
