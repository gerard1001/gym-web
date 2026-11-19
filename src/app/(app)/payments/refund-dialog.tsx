'use client';

import { RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { MoneyInput } from '@/components/money-input';
import { PaymentMethodPicker } from '@/components/payment-method-picker';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useCan } from '@/features/auth/queries';
import { useRequestRefund } from '@/features/payments/queries';
import { errorMessage, idempotencyKey, isApiError } from '@/lib/api/errors';
import { formatMoney } from '@/lib/format';
import type { PaymentDetail, PaymentMethod } from '@/shared';

/** Give money back from a payment. Managers refund at once; the desk sends a request. */
export function RefundDialog({ payment: p }: { payment: PaymentDetail }) {
  const t = useTranslations('refunds.request');
  const tc = useTranslations('common');
  const direct = useCan('payments.reverse');
  const refund = useRequestRefund();
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState('');
  const [amount, setAmount] = useState<number | null>(p.refundable);
  const [method, setMethod] = useState<PaymentMethod>(p.method);
  const [reference, setReference] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = () =>
    refund.mutate(
      {
        paymentId: p.id,
        idempotencyKey: key,
        body: {
          amount: amount ?? 0,
          method,
          methodOther: null,
          reference: reference.trim() || null,
          reason: reason.trim(),
        },
      },
      {
        onSuccess: (r) => {
          setOpen(false);
          if (r.replayed) toast.info(t('replayed'));
          else if (r.status === 'COMPLETED') toast.success(t('done', { number: r.refundNumber }));
          else toast.success(t('requested', { number: r.refundNumber }));
        },
        onError: (err) =>
          setErrors(
            isApiError(err)
              ? { ...err.fieldErrors, _: err.fieldErrors._ ?? errorMessage(err) }
              : { _: errorMessage(err) },
          ),
      },
    );

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setKey(idempotencyKey());
          setAmount(p.refundable);
          setMethod(p.method);
          setReference('');
          setReason('');
          setErrors({});
        }
        setOpen(next);
      }}
      trigger={
        <Button variant="outline">
          <RotateCcw data-icon="inline-start" /> {t('button')}
        </Button>
      }
      title={t('title', { receipt: p.receiptNumber })}
      description={t(direct ? 'bodyDirect' : 'bodyRequest', {
        amount: formatMoney(p.refundable, p.currency),
      })}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            variant="destructive-solid"
            loading={refund.isPending}
            disabled={!amount || amount > p.refundable || reason.trim().length < 3}
            onClick={submit}
          >
            {direct ? t('submit') : t('submitRequest')}
          </Button>
        </>
      }
    >
      <FieldGroup className="-mx-1 overflow-x-hidden px-1 pb-1 md:max-h-[60dvh] md:overflow-y-auto">
        <Field data-invalid={!!errors.amount}>
          <FieldLabel htmlFor="rf-amount">{t('amount')}</FieldLabel>
          <MoneyInput id="rf-amount" currency={p.currency} value={amount} onChange={setAmount} />
          <FieldError>{errors.amount}</FieldError>
        </Field>
        <Field>
          <FieldLabel>{t('method')}</FieldLabel>
          <PaymentMethodPicker value={method} onChange={setMethod} />
        </Field>
        {method !== 'CASH' ? (
          <Field>
            <FieldLabel htmlFor="rf-ref">{t('reference')}</FieldLabel>
            <Input id="rf-ref" value={reference} onChange={(e) => setReference(e.target.value)} />
          </Field>
        ) : null}
        <Field data-invalid={!!errors.reason}>
          <FieldLabel htmlFor="rf-reason">{t('reason')}</FieldLabel>
          <Textarea id="rf-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
          <FieldError>{errors.reason}</FieldError>
        </Field>
        <FormError message={errors._} />
      </FieldGroup>
    </ResponsiveDialog>
  );
}
