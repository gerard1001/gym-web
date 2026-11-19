'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { PhoneInput } from '@/components/phone-input';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldContent, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useSaveBillingAccount } from '@/features/billing/queries';
import { useGroups } from '@/features/groups/queries';
import { formatPhone } from '@/lib/format';
import { applyServerErrors } from '@/lib/forms';
import { type BillingAccount, PAYER_TYPES, billingAccountSchema } from '@/shared';
import { HelpTip } from '@/components/help-tip';

type FormIn = z.input<typeof billingAccountSchema>;
type FormOut = z.output<typeof billingAccountSchema>;

/** Whoever pays for others: a company, a school, a family organiser (optionally tied to a group). */
export function AccountDialog({ account: a, onClose }: { account?: BillingAccount; onClose: () => void }) {
  const t = useTranslations('invoices.accounts');
  const tf = useTranslations('invoices.accounts.form');
  const tc = useTranslations('common');
  const th = useTranslations('help');
  const save = useSaveBillingAccount();
  const { data: groups } = useGroups({ status: 'ACTIVE' });
  const [active, setActive] = useState(a?.isActive ?? true);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(billingAccountSchema),
    defaultValues: {
      name: a?.name ?? '',
      payerType: a?.payerType ?? 'COMPANY',
      groupId: a?.groupId ?? null,
      memberId: a?.memberId ?? null,
      contactName: a?.contactName ?? '',
      contactPhone: a?.contactPhone ? formatPhone(a.contactPhone) : '',
      contactEmail: a?.contactEmail ?? '',
      address: a?.address ?? '',
      notes: a?.notes ?? '',
    },
  });

  const submit = handleSubmit(async (values) => {
    try {
      if (a) {
        // payer type and links can't change after creation
        const { payerType: _p, memberId: _m, groupId: _g, ...rest } = values;
        await save.mutateAsync({ id: a.id, body: { ...rest, isActive: active } });
      } else {
        await save.mutateAsync({ body: values });
      }
      toast.success(tf('saved'));
      onClose();
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={
        <span className="inline-flex items-center gap-1.5">
          {a ? tf('editTitle', { name: a.name }) : tf('createTitle')}{' '}
          <HelpTip>{th('payments.payer')}</HelpTip>
        </span>
      }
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
            <FieldLabel htmlFor="ba-name">{tf('name')}</FieldLabel>
            <Input id="ba-name" placeholder={tf('namePlaceholder')} {...register('name')} />
            <FieldError errors={[errors.name]} />
          </Field>
          {a ? null : (
            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                control={control}
                name="payerType"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="ba-type">{tf('type')}</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="ba-type" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PAYER_TYPES.filter((p) => p !== 'MEMBER').map((p) => (
                          <SelectItem key={p} value={p}>
                            {t(`types.${p}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
              <Controller
                control={control}
                name="groupId"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="ba-group">{tf('group')}</FieldLabel>
                    <Select
                      value={field.value ?? 'none'}
                      onValueChange={(v) => field.onChange(v === 'none' ? null : v)}
                    >
                      <SelectTrigger id="ba-group" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">{tf('noGroup')}</SelectItem>
                        {groups?.map((g) => (
                          <SelectItem key={g.id} value={g.id}>
                            {g.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="ba-contact">{tf('contactName')}</FieldLabel>
              <Input id="ba-contact" {...register('contactName')} />
            </Field>
            <Field data-invalid={!!errors.contactPhone}>
              <FieldLabel htmlFor="ba-phone">{tf('contactPhone')}</FieldLabel>
              <PhoneInput id="ba-phone" {...register('contactPhone')} />
              <FieldError errors={[errors.contactPhone]} />
            </Field>
          </div>
          <Field data-invalid={!!errors.contactEmail}>
            <FieldLabel htmlFor="ba-email">{tf('contactEmail')}</FieldLabel>
            <Input id="ba-email" type="email" {...register('contactEmail')} />
            <FieldError errors={[errors.contactEmail]} />
          </Field>
          <Field>
            <FieldLabel htmlFor="ba-address">{tf('address')}</FieldLabel>
            <Input id="ba-address" {...register('address')} />
          </Field>
          <Field>
            <FieldLabel htmlFor="ba-notes">{tf('notes')}</FieldLabel>
            <Textarea id="ba-notes" rows={2} {...register('notes')} />
          </Field>
          {a ? (
            <Field orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor="ba-active">{tf('active')}</FieldLabel>
              </FieldContent>
              <Switch id="ba-active" checked={active} onCheckedChange={setActive} />
            </Field>
          ) : null}
          <FormError message={errors.root?.server?.message} />
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  );
}
