'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { MoneyInput } from '@/components/money-input';
import { PaymentMethodPicker } from '@/components/payment-method-picker';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useRecordPayment } from '@/features/payments/queries';
import { errorMessage, idempotencyKey, isApiError } from '@/lib/api/errors';
import { formatDate, formatMoney } from '@/lib/format';
import type { MemberDetail, PaymentMethod } from '@/shared';

import { PaymentWaitingWarning } from './payment-waiting';

/** Money received from a member, towards a membership or their oldest unpaid ones. */
export function RecordPaymentDialog({
  member,
  trigger,
  onClose,
}: {
  member: MemberDetail;
  /** Without one the dialog opens as soon as it mounts (the top bar's "Record a payment"). */
  trigger?: React.ReactNode;
  onClose?: () => void;
}) {
  const t = useTranslations('recordPayment');
  const tc = useTranslations('common');
  const router = useRouter();
  const record = useRecordPayment();
  const currency = member.subscriptions[0]?.currency ?? 'RWF';
  const unpaid = member.subscriptions.filter((s) => s.balance > 0 && s.state !== 'CANCELLED');

  const [open, setOpen] = useState(false);
  // One key per opening of the dialog: a double tap or a retry can't record the money twice.
  const [key, setKey] = useState('');
  const [amount, setAmount] = useState<number | null>(null);
  const [method, setMethod] = useState<PaymentMethod>('MTN_MOMO');
  const [methodOther, setMethodOther] = useState('');
  const [reference, setReference] = useState('');
  const [subscriptionId, setSubscriptionId] = useState('auto');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const onOpenChange = (next: boolean) => {
    if (next) {
      setKey(idempotencyKey());
      setAmount(member.balance > 0 ? member.balance : null);
      setMethod('MTN_MOMO');
      setMethodOther('');
      setReference('');
      setSubscriptionId(unpaid.length === 1 ? unpaid[0]!.id : 'auto');
      setNotes('');
      setErrors({});
    }
    setOpen(next);
    if (!next) onClose?.();
  };
  // no trigger: opened from elsewhere, so open now (once)
  const opened = useRef(false);
  useEffect(() => {
    if (trigger || opened.current) return;
    opened.current = true;
    onOpenChange(true);
  });

  const submit = () => {
    if (!amount) return setErrors({ amount: t('amountRequired') });
    record.mutate(
      {
        idempotencyKey: key,
        body: {
          memberId: member.id,
          amount,
          method,
          methodOther: method === 'OTHER' ? methodOther.trim() || null : null,
          reference: reference.trim() || null,
          notes: notes.trim() || null,
          subscriptionId: subscriptionId === 'auto' ? undefined : subscriptionId,
        },
      },
      {
        onSuccess: (payment) => {
          setOpen(false);
          onClose?.();
          const receipt = {
            label: t('printReceipt'),
            onClick: () => router.push(`/payments/${payment.id}/receipt`),
          };
          if (payment.replayed) toast.info(t('replayed'), { action: receipt });
          else
            toast.success(t('recorded', { amount: formatMoney(payment.amount, payment.currency) }), {
              action: receipt,
            });
        },
        onError: (err) =>
          setErrors(
            isApiError(err)
              ? { ...err.fieldErrors, _: err.fieldErrors._ ?? errorMessage(err) }
              : { _: errorMessage(err) },
          ),
      },
    );
  };

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      trigger={trigger}
      title={t('title')}
      description={
        member.balance > 0
          ? `${t('subtitle', { name: member.fullName })} · ${t('owes', { amount: formatMoney(member.balance, currency) })}`
          : t('subtitle', { name: member.fullName })
      }
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button loading={record.isPending} onClick={submit}>
            {t('submit')}
          </Button>
        </>
      }
    >
      <FieldGroup className="-mx-1 overflow-x-hidden px-1 pb-1 md:max-h-[60dvh] md:overflow-y-auto">
        <PaymentWaitingWarning member={member} currency={currency} />
        <Field data-invalid={!!errors.amount}>
          <FieldLabel htmlFor="pay-amount">{t('amount')}</FieldLabel>
          <MoneyInput id="pay-amount" currency={currency} value={amount} onChange={setAmount} autoFocus />
          <FieldError>{errors.amount}</FieldError>
        </Field>
        <Field>
          <FieldLabel>{t('method')}</FieldLabel>
          <PaymentMethodPicker value={method} onChange={setMethod} />
        </Field>
        {method === 'OTHER' ? (
          <Field data-invalid={!!errors.methodOther}>
            <FieldLabel htmlFor="pay-method-other">{t('methodOther')}</FieldLabel>
            <Input
              id="pay-method-other"
              value={methodOther}
              onChange={(e) => setMethodOther(e.target.value)}
            />
            <FieldError>{errors.methodOther}</FieldError>
          </Field>
        ) : null}
        {method !== 'CASH' ? (
          <Field>
            <FieldLabel htmlFor="pay-reference">{t('reference')}</FieldLabel>
            <Input
              id="pay-reference"
              placeholder={t('referencePlaceholder')}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
          </Field>
        ) : null}
        {unpaid.length > 1 ? (
          <Field>
            <FieldLabel htmlFor="pay-for">{t('for')}</FieldLabel>
            <Select value={subscriptionId} onValueChange={setSubscriptionId}>
              <SelectTrigger id="pay-for" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">{t('forAuto')}</SelectItem>
                {unpaid.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.planName} · {formatDate(s.startDate)} · {formatMoney(s.balance, s.currency)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        ) : null}
        <Field>
          <FieldLabel htmlFor="pay-notes">{t('notes')}</FieldLabel>
          <Textarea id="pay-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <FormError message={errors._} />
      </FieldGroup>
    </ResponsiveDialog>
  );
}
