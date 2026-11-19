'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { PrerequisiteAlert } from '@/components/prerequisite-alert';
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
import { useDiscounts, useSavePromotion } from '@/features/discounts/queries';
import { applyServerErrors } from '@/lib/forms';
import { PROMOTION_AUDIENCES, PROMOTION_STATUSES, type Promotion, promotionSchema } from '@/shared';

type FormIn = z.input<typeof promotionSchema>;
type FormOut = z.output<typeof promotionSchema>;

/** A campaign around a discount: with a code staff type in, or automatic for eligible sales. */
export function PromotionDialog({
  promotion: p,
  onClose,
  onCreateDiscount,
}: {
  promotion?: Promotion;
  onClose: () => void;
  /** Shown when there is no active discount yet: open "New discount" instead. */
  onCreateDiscount?: () => void;
}) {
  const t = useTranslations('discounts');
  const tf = useTranslations('discounts.promoForm');
  const td = useTranslations('discounts.form');
  const tc = useTranslations('common');
  const { data: discounts } = useDiscounts({ status: 'ACTIVE' });
  const save = useSavePromotion();

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(promotionSchema),
    defaultValues: {
      name: p?.name ?? '',
      description: p?.description ?? '',
      code: p?.code ?? null,
      discountId: p?.discount.id ?? '',
      validFrom: p?.validFrom ?? null,
      validUntil: p?.validUntil ?? null,
      usageLimit: p?.usageLimit ?? null,
      perMemberLimit: p?.perMemberLimit ?? null,
      audience: p?.audience ?? 'ALL',
      isPublic: p?.isPublic ?? false,
      status: p && p.status !== 'EXPIRED' ? p.status : 'DRAFT',
    },
  });

  const submit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ id: p?.id, body: values });
      toast.success(t('saved'));
      onClose();
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  const optionalNumber = { setValueAs: (v: unknown) => (v === '' || v === null ? null : Number(v)) };
  const nullIfEmpty = { setValueAs: (v: unknown) => (v ? v : null) };
  // the edited promotion's discount may no longer be active: keep it selectable
  const options = [...(discounts ?? [])];
  if (p && !options.some((d) => d.id === p.discount.id)) options.unshift(p.discount);

  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={p ? tf('editTitle', { name: p.name }) : tf('createTitle')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button loading={isSubmitting} disabled={!options.length} onClick={() => void submit()}>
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
          {discounts && !options.length ? (
            <PrerequisiteAlert
              title={tf('noDiscountsTitle')}
              action={
                onCreateDiscount ? (
                  <Button size="sm" variant="outline" type="button" onClick={onCreateDiscount}>
                    <Plus data-icon="inline-start" /> {tf('createDiscount')}
                  </Button>
                ) : null
              }
            >
              {tf('noDiscounts')}
            </PrerequisiteAlert>
          ) : null}
          <Field data-invalid={!!errors.name}>
            <FieldLabel htmlFor="p-name">{tf('name')}</FieldLabel>
            <Input id="p-name" placeholder={tf('namePlaceholder')} {...register('name')} />
            <FieldError errors={[errors.name]} />
          </Field>
          <Field data-invalid={!!errors.code}>
            <FieldLabel htmlFor="p-code">{tf('code')}</FieldLabel>
            <Input
              id="p-code"
              className="max-w-56 font-mono uppercase"
              {...register('code', {
                setValueAs: (v: unknown) =>
                  typeof v === 'string' && v.trim() ? v.trim().toUpperCase() : null,
              })}
            />
            <FieldDescription>{tf('codeHint')}</FieldDescription>
            <FieldError errors={[errors.code]} />
          </Field>
          <Controller
            control={control}
            name="discountId"
            render={({ field }) => (
              <Field data-invalid={!!errors.discountId}>
                <FieldLabel htmlFor="p-discount">{tf('discount')}</FieldLabel>
                {options.length ? (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="p-discount" className="w-full">
                      <SelectValue placeholder={tf('discount')} />
                    </SelectTrigger>
                    <SelectContent>
                      {options.map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.name} · {d.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="text-caption font-semibold text-warning-soft-foreground">
                    {tf('noDiscountsShort')}
                  </p>
                )}
                <FieldError errors={[errors.discountId]} />
              </Field>
            )}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              control={control}
              name="audience"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="p-audience">{tf('audience')}</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="p-audience" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PROMOTION_AUDIENCES.map((a) => (
                        <SelectItem key={a} value={a}>
                          {t(`audiences.${a}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="p-status">{td('status')}</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="p-status" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PROMOTION_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {t(`states.${s}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="p-from">{td('validFrom')}</FieldLabel>
              <Input id="p-from" type="date" {...register('validFrom', nullIfEmpty)} />
            </Field>
            <Field data-invalid={!!errors.validUntil}>
              <FieldLabel htmlFor="p-until">{td('validUntil')}</FieldLabel>
              <Input id="p-until" type="date" {...register('validUntil', nullIfEmpty)} />
              <FieldError errors={[errors.validUntil]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="p-limit">{td('usageLimit')}</FieldLabel>
              <Input id="p-limit" type="number" min={1} {...register('usageLimit', optionalNumber)} />
              <FieldDescription>{td('usageLimitHint')}</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="p-per">{tf('perMember')}</FieldLabel>
              <Input id="p-per" type="number" min={1} {...register('perMemberLimit', optionalNumber)} />
            </Field>
          </div>
          <Controller
            control={control}
            name="isPublic"
            render={({ field }) => (
              <Field orientation="horizontal">
                <FieldContent>
                  <FieldLabel htmlFor="p-public">{tf('isPublic')}</FieldLabel>
                </FieldContent>
                <Switch id="p-public" checked={!!field.value} onCheckedChange={field.onChange} />
              </Field>
            )}
          />
          <Field>
            <FieldLabel htmlFor="p-desc">{td('description')}</FieldLabel>
            <Textarea id="p-desc" rows={2} {...register('description')} />
          </Field>
          <FormError message={errors.root?.server?.message} />
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  );
}
