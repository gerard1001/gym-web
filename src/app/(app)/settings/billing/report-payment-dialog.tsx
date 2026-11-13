'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { MoneyInput } from '@/components/money-input';
import { PhoneInput } from '@/components/phone-input';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useSaasMutations } from '@/features/saas/queries';
import { errorMessage, isApiError } from '@/lib/api/errors';
import { formatMoney, toLocalInput, zonedIso } from '@/lib/format';
import { PAYMENT_METHOD_LABELS, SAAS_PAYMENT_METHODS, type SaasInvoiceInfo } from '@/shared';

type Method = (typeof SAAS_PAYMENT_METHODS)[number];
const TZ = 'Africa/Kigali';

/** "We paid GymPin": a platform admin checks it against GymPin's statement, then confirms. */
export function ReportPaymentDialog({ invoice, onClose }: { invoice: SaasInvoiceInfo; onClose: () => void }) {
  const t = useTranslations('billing.report');
  const tc = useTranslations('common');
  const { reportPayment } = useSaasMutations();
  const [now] = useState(() => toLocalInput(new Date().toISOString(), TZ));
  const [amount, setAmount] = useState<number | null>(invoice.amountDue);
  const [method, setMethod] = useState<Method>('MTN_MOMO');
  const [reference, setReference] = useState('');
  const [payerPhone, setPayerPhone] = useState('');
  const [paidAt, setPaidAt] = useState(now);
  const [note, setNote] = useState('');
  const canSend = !!amount && !!paidAt && (reference.trim().length >= 4 || payerPhone.trim().length >= 9);

  const err = reportPayment.error;
  const message = !err
    ? undefined
    : isApiError(err)
      ? (Object.values(err.fieldErrors)[0] ?? errorMessage(err))
      : errorMessage(err);

  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('title', { number: invoice.number })}
      description={t('subtitle', { amount: formatMoney(invoice.amountDue, 'RWF') })}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            disabled={!canSend}
            loading={reportPayment.isPending}
            onClick={() =>
              reportPayment.mutate(
                {
                  invoiceId: invoice.id,
                  body: {
                    amount: amount ?? 0,
                    method,
                    reference: reference.trim() || null,
                    payerPhone: payerPhone.trim() || undefined,
                    paidAt: zonedIso(paidAt, TZ),
                    note: note.trim() || undefined,
                  },
                },
                {
                  onSuccess: () => {
                    toast.success(t('sent'));
                    onClose();
                  },
                },
              )
            }
          >
            {t('submit')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field>
          <FieldLabel htmlFor="rp-amount">{t('amount')}</FieldLabel>
          <MoneyInput id="rp-amount" currency="RWF" value={amount} onChange={setAmount} />
        </Field>
        <Field>
          <FieldLabel>{t('method')}</FieldLabel>
          <ToggleGroup
            type="single"
            variant="outline"
            className="flex-wrap"
            value={method}
            onValueChange={(v) => v && setMethod(v as Method)}
          >
            {SAAS_PAYMENT_METHODS.map((m) => (
              <ToggleGroupItem key={m} value={m} className="px-3">
                {PAYMENT_METHOD_LABELS[m]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>
        <Field>
          <FieldLabel htmlFor="rp-when">{t('when')}</FieldLabel>
          <Input
            id="rp-when"
            type="datetime-local"
            max={now}
            value={paidAt}
            onChange={(e) => setPaidAt(e.target.value)}
            className="w-56"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="rp-ref">{t('reference')}</FieldLabel>
          <Input
            id="rp-ref"
            autoComplete="off"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
          <FieldDescription>{t('referenceHint')}</FieldDescription>
        </Field>
        {method !== 'BANK_TRANSFER' ? (
          <Field>
            <FieldLabel htmlFor="rp-phone">{t('payerPhone')}</FieldLabel>
            <PhoneInput
              id="rp-phone"
              autoComplete="off"
              placeholder={method === 'AIRTEL_MONEY' ? '734 123 456' : undefined}
              value={payerPhone}
              onChange={(e) => setPayerPhone(e.target.value)}
            />
          </Field>
        ) : null}
        <Field>
          <FieldLabel htmlFor="rp-note">{t('note')}</FieldLabel>
          <Textarea id="rp-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <FormError message={message} />
      </div>
    </ResponsiveDialog>
  );
}
