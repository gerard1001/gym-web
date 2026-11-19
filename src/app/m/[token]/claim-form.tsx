'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { FormError } from '@/components/form-error';
import { MoneyInput } from '@/components/money-input';
import { PhoneInput } from '@/components/phone-input';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { PortalClaimInput } from '@/features/portal/api';
import { usePortalClaimMutations } from '@/features/portal/queries';
import { errorMessage, isApiError } from '@/lib/api/errors';
import { toLocalInput, zonedIso } from '@/lib/format';
import { CLAIM_METHODS, type GymPaymentDetails } from '@/shared';

type Method = (typeof CLAIM_METHODS)[number];

/** Methods the gym actually listed come first, and the first one is picked. */
function methodsFor(payTo: GymPaymentDetails): Method[] {
  const has: Record<Method, boolean> = {
    MTN_MOMO: !!(payTo.momoPayCode || payTo.momoNumber),
    AIRTEL_MONEY: !!payTo.airtelNumber,
    BANK_TRANSFER: !!payTo.bankAccount,
  };
  const listed = CLAIM_METHODS.filter((m) => has[m]);
  return listed.length ? listed : [...CLAIM_METHODS];
}

/** "+250788555202" → "788 555 202", the way PhoneInput expects it typed. */
function nationalNumber(phone: string | null | undefined) {
  const digits = (phone ?? '').replace(/\D/g, '');
  if (!digits.startsWith('250') || digits.length !== 12) return phone ?? '';
  const n = digits.slice(3);
  return `${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}`;
}

/**
 * "I paid": amount (prefilled), how, and what lets the gym find it on their statement.
 * MoMo Pay and bank payments come with a transaction ID; a MoMo transfer to a phone number
 * doesn't (the payer's SMS has none), so then the gym matches the number it came from, the
 * amount and the time against their own "You have received" message.
 */
export function ClaimForm({
  token,
  payTo,
  currency,
  timeZone,
  memberPhone,
  target,
  defaultAmount,
  onDone,
}: {
  token: string;
  payTo: GymPaymentDetails;
  currency: string;
  timeZone: string;
  /** Prefills "number you paid from". */
  memberPhone: string | null;
  target: Pick<PortalClaimInput, 'kind' | 'planId' | 'priceOptionId' | 'promotionCode' | 'startDate'>;
  defaultAmount: number;
  onDone: () => void;
}) {
  const t = useTranslations('portal.claim');
  const tm = useTranslations('portal.methods');
  const methods = methodsFor(payTo);
  const { claim } = usePortalClaimMutations(token);
  const [now] = useState(() => toLocalInput(new Date().toISOString(), timeZone));
  const [amount, setAmount] = useState<number | null>(defaultAmount);
  const [method, setMethod] = useState<Method>(methods[0]!);
  const [reference, setReference] = useState('');
  const [payerPhone, setPayerPhone] = useState(() => nationalNumber(memberPhone));
  const [payerName, setPayerName] = useState('');
  const [paidAt, setPaidAt] = useState(now);
  const [note, setNote] = useState('');
  const ref = reference.trim();
  const canSend = !!amount && !!paidAt && (ref.length >= 4 || payerPhone.trim().length >= 9);

  const error = claimError(claim.error);
  function claimError(err: unknown): string | null {
    if (!err) return null;
    if (!isApiError(err)) return errorMessage(err);
    const key = `errors.${err.code}` as Parameters<typeof t>[0];
    if (t.has(key)) return t(key);
    return Object.values(err.fieldErrors)[0] ?? errorMessage(err);
  }

  const submit = () =>
    claim.mutate(
      {
        ...target,
        amount: amount ?? 0,
        method,
        reference: ref || null,
        payerPhone: payerPhone.trim() || undefined,
        payerName: payerName.trim() || undefined,
        paidAt: zonedIso(paidAt, timeZone),
        note: note.trim() || undefined,
      },
      { onSuccess: onDone },
    );

  return (
    <div className="space-y-4">
      <Field>
        <FieldLabel htmlFor="c-amount">{t('amount')}</FieldLabel>
        <MoneyInput id="c-amount" currency={currency} value={amount} onChange={setAmount} />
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
          {methods.map((m) => (
            <ToggleGroupItem key={m} value={m} className="px-3">
              {tm(m)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>
      <Field>
        <FieldLabel htmlFor="c-when">{t('when')}</FieldLabel>
        <Input
          id="c-when"
          type="datetime-local"
          max={now}
          value={paidAt}
          onChange={(e) => setPaidAt(e.target.value)}
          className="w-56"
        />
        <FieldDescription>{t('whenHint')}</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor="c-ref">{t('reference')}</FieldLabel>
        <Input
          id="c-ref"
          autoComplete="off"
          inputMode="text"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          placeholder={method === 'BANK_TRANSFER' ? t('referencePlaceholderBank') : t('referencePlaceholder')}
        />
        <FieldDescription>
          {method === 'BANK_TRANSFER' ? t('referenceHintBank') : t('referenceHint')}
        </FieldDescription>
      </Field>
      {method !== 'BANK_TRANSFER' ? (
        <div className="space-y-4">
          <Field>
            <FieldLabel htmlFor="c-phone">{t('payerPhone')}</FieldLabel>
            <PhoneInput
              id="c-phone"
              autoComplete="off"
              placeholder={method === 'AIRTEL_MONEY' ? '734 123 456' : undefined}
              value={payerPhone}
              onChange={(e) => setPayerPhone(e.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="c-name">{t('payerName')}</FieldLabel>
            <Input
              id="c-name"
              autoComplete="off"
              value={payerName}
              onChange={(e) => setPayerName(e.target.value)}
            />
            <FieldDescription>{t('payerNameHint')}</FieldDescription>
          </Field>
        </div>
      ) : null}
      <Field>
        <FieldLabel htmlFor="c-note">{t('note')}</FieldLabel>
        <Textarea id="c-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <FormError message={error ?? undefined} />
      <Button
        size="lg"
        variant="pop"
        className="w-full"
        disabled={!canSend}
        loading={claim.isPending}
        onClick={submit}
      >
        {t('submit')}
      </Button>
      <p className="text-center text-caption text-muted-foreground">{t('afterNote')}</p>
    </div>
  );
}
