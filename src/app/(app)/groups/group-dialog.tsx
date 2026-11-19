'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { PhoneInput } from '@/components/phone-input';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useCan } from '@/features/auth/queries';
import { useDiscounts } from '@/features/discounts/queries';
import { useSaveGroup } from '@/features/groups/queries';
import { formatPhone } from '@/lib/format';
import { applyServerErrors } from '@/lib/forms';
import { GROUP_TYPES, type GroupDetail, groupSchema } from '@/shared';

type FormIn = z.input<typeof groupSchema>;
type FormOut = z.output<typeof groupSchema>;

export function GroupDialog({ group: g, onClose }: { group?: GroupDetail; onClose: () => void }) {
  const t = useTranslations('groups');
  const tf = useTranslations('groups.form');
  const tc = useTranslations('common');
  const router = useRouter();
  // listing discounts needs subscriptions.manage; without it the default discount isn't offered
  const canSeeDiscounts = useCan('subscriptions.manage');
  const { data: discounts } = useDiscounts({ status: 'ACTIVE' }, canSeeDiscounts);
  const save = useSaveGroup();

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(groupSchema),
    defaultValues: {
      name: g?.name ?? '',
      groupType: g?.groupType ?? 'FAMILY',
      description: g?.description ?? '',
      contactName: g?.contactName ?? '',
      contactPhone: g?.contactPhone ? formatPhone(g.contactPhone) : '',
      defaultDiscountId: g?.defaultDiscountId ?? null,
    },
  });

  const submit = handleSubmit(async (values) => {
    try {
      const saved = await save.mutateAsync({ id: g?.id, body: values });
      toast.success(tf('saved'));
      onClose();
      if (!g) router.push(`/groups/${saved.id}`);
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={g ? tf('editTitle', { name: g.name }) : tf('createTitle')}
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
          <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="g-name">{tf('name')}</FieldLabel>
              <Input id="g-name" placeholder={tf('namePlaceholder')} {...register('name')} />
              <FieldError errors={[errors.name]} />
            </Field>
            <Controller
              control={control}
              name="groupType"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="g-type">{tf('type')}</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="g-type" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {GROUP_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {t(`types.${type}`)}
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
              <FieldLabel htmlFor="g-contact">{tf('contactName')}</FieldLabel>
              <Input id="g-contact" {...register('contactName')} />
            </Field>
            <Field data-invalid={!!errors.contactPhone}>
              <FieldLabel htmlFor="g-phone">{tf('contactPhone')}</FieldLabel>
              <PhoneInput id="g-phone" {...register('contactPhone')} />
              <FieldError errors={[errors.contactPhone]} />
            </Field>
          </div>
          {canSeeDiscounts ? (
            <Controller
              control={control}
              name="defaultDiscountId"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="g-discount">{tf('defaultDiscount')}</FieldLabel>
                  <Select
                    value={field.value ?? 'none'}
                    onValueChange={(v) => field.onChange(v === 'none' ? null : v)}
                  >
                    <SelectTrigger id="g-discount" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{tf('noDiscount')}</SelectItem>
                      {discounts?.map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.name} · {d.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldDescription>{tf('defaultDiscountHint')}</FieldDescription>
                </Field>
              )}
            />
          ) : null}
          <Field>
            <FieldLabel htmlFor="g-desc">{tf('description')}</FieldLabel>
            <Textarea id="g-desc" rows={2} {...register('description')} />
          </Field>
          <FormError message={errors.root?.server?.message} />
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  );
}
