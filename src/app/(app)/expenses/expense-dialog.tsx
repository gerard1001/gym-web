'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { MoneyInput } from '@/components/money-input';
import { PaymentMethodPicker } from '@/components/payment-method-picker';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useCan, useMe } from '@/features/auth/queries';
import { useBranches } from '@/features/branches/queries';
import { useExpenseCategories, useSaveExpense } from '@/features/expenses/queries';
import { applyServerErrors } from '@/lib/forms';
import { type Expense, type PaymentMethod, createExpenseSchema, todayInTimezone } from '@/shared';

import { paidAtFor } from './paid-on';

type FormIn = z.input<typeof createExpenseSchema>;
type FormOut = z.output<typeof createExpenseSchema>;

/** Record an expense (optionally already paid), or edit one the viewer may still change. */
export function ExpenseDialog({ expense: e, onClose }: { expense?: Expense; onClose: () => void }) {
  const t = useTranslations('expenses.form');
  const tc = useTranslations('common');
  const canManage = useCan('expenses.manage');
  const { data: me } = useMe();
  const timezone = me?.tenant?.timezone ?? 'Africa/Kigali';
  const currency = me?.tenant?.currency ?? 'RWF';
  const today = todayInTimezone(timezone);
  const { data: categories = [] } = useExpenseCategories();
  const { data: branches = [] } = useBranches();
  const save = useSaveExpense();
  const [paid, setPaid] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>('CASH');
  const [reference, setReference] = useState('');
  const [paidOn, setPaidOn] = useState(today);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(createExpenseSchema),
    defaultValues: {
      description: e?.description ?? '',
      amount: e?.amount ?? (undefined as unknown as number),
      expenseDate: e?.expenseDate ?? today,
      categoryId: e?.category?.id ?? null,
      branchId: e?.branch?.id ?? null,
      vendorName: e?.vendorName ?? '',
      notes: e?.notes ?? '',
    },
  });

  const submit = handleSubmit(async (values) => {
    try {
      const body = e
        ? {
            description: values.description,
            amount: values.amount,
            expenseDate: values.expenseDate,
            categoryId: values.categoryId ?? null,
            branchId: values.branchId ?? null,
            vendorName: values.vendorName,
            notes: values.notes,
          }
        : {
            ...values,
            paid: paid
              ? {
                  method,
                  reference: reference.trim() || undefined,
                  paidAt: paidAtFor(paidOn, today, timezone),
                }
              : undefined,
          };
      const saved = await save.mutateAsync({ id: e?.id, body });
      toast.success(
        e
          ? t('updated')
          : saved.status === 'DRAFT'
            ? t('sentForApproval')
            : saved.status === 'PAID'
              ? t('savedPaid')
              : t('saved'),
      );
      onClose();
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  // categories that were turned off still show on expenses that use them
  const options =
    e?.category && !categories.some((c) => c.id === e.category!.id)
      ? [...categories, { ...e.category, isActive: false }]
      : categories;

  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={e ? t('editTitle') : t('createTitle')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button loading={isSubmitting} onClick={() => void submit()}>
            {e ? tc('save') : t('submit')}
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
          {!e && !canManage ? (
            <Alert variant="info">
              <AlertDescription>{t('approvalNote')}</AlertDescription>
            </Alert>
          ) : null}
          <Field data-invalid={!!errors.description}>
            <FieldLabel htmlFor="x-desc">{t('description')}</FieldLabel>
            <Input id="x-desc" placeholder={t('descriptionPlaceholder')} {...register('description')} />
            <FieldError errors={[errors.description]} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              control={control}
              name="amount"
              render={({ field }) => (
                <Field data-invalid={!!errors.amount}>
                  <FieldLabel htmlFor="x-amount">{t('amount')}</FieldLabel>
                  <MoneyInput
                    id="x-amount"
                    currency={currency}
                    value={field.value}
                    onChange={(v) => field.onChange(v ?? undefined)}
                  />
                  <FieldError errors={[errors.amount]} />
                </Field>
              )}
            />
            <Field data-invalid={!!errors.expenseDate}>
              <FieldLabel htmlFor="x-date">{t('date')}</FieldLabel>
              <Input id="x-date" type="date" max={today} {...register('expenseDate')} />
              <FieldError errors={[errors.expenseDate]} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              control={control}
              name="categoryId"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="x-cat">{t('category')}</FieldLabel>
                  <Select
                    value={field.value ?? 'none'}
                    onValueChange={(v) => field.onChange(v === 'none' ? null : v)}
                  >
                    <SelectTrigger id="x-cat" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{t('noCategory')}</SelectItem>
                      {options.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
            <Field>
              <FieldLabel htmlFor="x-vendor">{t('vendor')}</FieldLabel>
              <Input id="x-vendor" placeholder={t('vendorPlaceholder')} {...register('vendorName')} />
            </Field>
          </div>
          {branches.length > 1 ? (
            <Controller
              control={control}
              name="branchId"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="x-branch">{t('branch')}</FieldLabel>
                  <Select
                    value={field.value ?? 'auto'}
                    onValueChange={(v) => field.onChange(v === 'auto' ? null : v)}
                  >
                    <SelectTrigger id="x-branch" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto">{e ? t('noBranch') : t('myBranch')}</SelectItem>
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
          <Field>
            <FieldLabel htmlFor="x-notes">{t('notes')}</FieldLabel>
            <Textarea id="x-notes" rows={2} {...register('notes')} />
          </Field>

          {!e ? (
            <>
              <label className="flex items-center gap-3 font-semibold">
                <Switch checked={paid} onCheckedChange={setPaid} />
                {canManage ? t('alreadyPaid') : t('pettyCash')}
              </label>
              {paid ? (
                <div className="space-y-4 rounded-xl bg-muted/50 p-3">
                  <Field>
                    <FieldLabel>{t('method')}</FieldLabel>
                    <PaymentMethodPicker value={method} onChange={setMethod} />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field>
                      <FieldLabel htmlFor="x-ref">{t('reference')}</FieldLabel>
                      <Input id="x-ref" value={reference} onChange={(ev) => setReference(ev.target.value)} />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="x-paidon">{t('paidOn')}</FieldLabel>
                      <Input
                        id="x-paidon"
                        type="date"
                        max={today}
                        value={paidOn}
                        onChange={(ev) => setPaidOn(ev.target.value)}
                      />
                    </Field>
                  </div>
                </div>
              ) : null}
            </>
          ) : null}
          <FormError message={errors.root?.server?.message} />
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  );
}
