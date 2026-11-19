'use client';

import { Check, CircleCheck, Clock, Copy, Files, Smartphone, TriangleAlert, Wallet, X } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { MoneyInput } from '@/components/money-input';
import { StartDatePicker } from '@/components/start-date-picker';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useClaimDecisions } from '@/features/claims/queries';
import { useSalePreview } from '@/features/subscriptions/queries';
import { errorMessage, isApiError } from '@/lib/api/errors';
import { formatDate, formatDateTime, formatMoney, formatPhone } from '@/lib/format';
import { cn } from '@/lib/utils';
import { PAYMENT_METHOD_LABELS, type PaymentClaim } from '@/shared';
import { useCanAct } from '@/features/saas/queries';

/**
 * One "I paid" claim from a member's page: what, how much, how to find it on the statement, and
 * (while waiting) Confirm / Reject. Used by Payments to confirm and on the member profile.
 */
export function ClaimItem({
  claim: c,
  currency,
  timezone,
  byId,
  showMember = true,
  className,
}: {
  claim: PaymentClaim;
  currency: string;
  timezone: string;
  /** Other loaded claims, to name the members in the "maybe the same payment" warning. */
  byId?: Map<string, PaymentClaim>;
  /** Off on the member's own profile. */
  showMember?: boolean;
  className?: string;
}) {
  const t = useTranslations('claims');
  const canRecord = useCanAct('payments', 'payments.record');
  const canSell = useCanAct('sales', 'subscriptions.manage');
  const [confirming, setConfirming] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const needsSell = c.kind === 'RENEW' && !canSell;
  return (
    <>
      <li className={cn('flex flex-col gap-3 p-4 sm:flex-row sm:items-start', className)}>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="flex flex-wrap items-center gap-2">
            {showMember ? (
              <>
                <Link href={`/members/${c.member.id}`} className="font-semibold hover:underline">
                  {c.member.fullName}
                </Link>
                <span className="text-caption text-muted-foreground tabular-nums">
                  {c.member.memberNumber}
                </span>
              </>
            ) : null}
            <StatusBadge status={c.status} />
          </p>
          <p className="text-body">
            {c.kind === 'RENEW' ? (c.planName ?? t('renewal')) : t('balance')} ·{' '}
            {c.creditToUse ? (
              <>
                <span className="font-bold tabular-nums">{formatMoney(c.creditToUse, currency)}</span>{' '}
                {t('fromCredit')} +{' '}
              </>
            ) : null}
            <span className="font-bold tabular-nums">{formatMoney(c.amount, currency)}</span>{' '}
            {PAYMENT_METHOD_LABELS[c.method]}
          </p>
          {c.kind === 'RENEW' && c.status === 'PENDING' ? (
            <p className="text-caption text-muted-foreground">
              {c.startDate ? t('startsOn', { date: formatDate(c.startDate) }) : t('startsAfter')}
            </p>
          ) : null}
          <p className="flex flex-wrap items-center gap-x-3 text-caption text-muted-foreground">
            {c.reference ? (
              <span className="inline-flex items-center gap-1 font-mono text-foreground">
                {c.reference}
                <CopyRef value={c.reference} />
              </span>
            ) : (
              <span className="text-foreground">{t('noReference')}</span>
            )}
            {c.payerPhone ? (
              <span className="inline-flex items-center gap-1 text-foreground">
                <Smartphone className="size-3.5 text-muted-foreground" />
                <PayerPhone phone={c.payerPhone} />
                {c.payerName ? <span className="text-muted-foreground">({c.payerName})</span> : null}
              </span>
            ) : null}
            <span>{t('paidAt', { when: formatDateTime(c.paidAt, timezone) })}</span>
          </p>
          {c.kind === 'BALANCE' && c.expectedAmount !== null ? (
            <p className="text-caption text-muted-foreground">
              {t('owes', { amount: formatMoney(c.expectedAmount, currency) })}
            </p>
          ) : c.mismatch && c.expectedAmount !== null ? (
            <p className="flex items-center gap-1.5 text-caption font-semibold text-warning-soft-foreground">
              <TriangleAlert className="size-3.5" />
              {c.creditToUse
                ? t('mismatchAfterCredit', {
                    expected: formatMoney(c.expectedAmount, currency),
                    credit: formatMoney(c.creditToUse, currency),
                  })
                : t('mismatch', { expected: formatMoney(c.expectedAmount, currency) })}
            </p>
          ) : null}
          {c.similarClaimIds?.length ? (
            <p className="flex items-center gap-1.5 text-caption font-semibold text-warning-soft-foreground">
              <Files className="size-3.5" />
              {similarText(c.similarClaimIds, byId ?? new Map(), t)}
            </p>
          ) : null}
          {c.note ? <p className="text-caption">“{c.note}”</p> : null}
          {c.status === 'REJECTED' && c.rejectReason ? (
            <p className="text-caption text-destructive-soft-foreground">
              {t('rejectedBecause', { reason: c.rejectReason })}
            </p>
          ) : null}
          {c.decidedBy ? (
            <p className="text-caption text-muted-foreground">
              {t('decided', { name: c.decidedBy, when: formatDateTime(c.decidedAt, timezone) })}
            </p>
          ) : null}
        </div>
        {c.status === 'PENDING' && canRecord ? (
          <div className="flex shrink-0 gap-2">
            <Button variant="pop" disabled={needsSell} onClick={() => setConfirming(true)}>
              <Check data-icon="inline-start" /> {t('confirm')}
            </Button>
            <Button variant="outline" onClick={() => setRejecting(true)}>
              <X data-icon="inline-start" /> {t('reject')}
            </Button>
          </div>
        ) : null}
        {c.status === 'PENDING' && needsSell && canRecord ? (
          <p className="text-caption text-muted-foreground sm:hidden">{t('needsSell')}</p>
        ) : null}
      </li>
      {confirming ? (
        <ConfirmDialog
          claim={c}
          currency={currency}
          timezone={timezone}
          onClose={() => setConfirming(false)}
        />
      ) : null}
      {rejecting ? <RejectDialog claim={c} onClose={() => setRejecting(false)} /> : null}
    </>
  );
}

function StatusBadge({ status }: { status: PaymentClaim['status'] }) {
  const t = useTranslations('claims.statuses');
  const v = {
    PENDING: 'warning',
    CONFIRMED: 'success',
    REJECTED: 'destructive',
    CANCELLED: 'neutral',
  } as const;
  const Icon = status === 'CONFIRMED' ? CircleCheck : status === 'PENDING' ? Clock : X;
  return (
    <Badge variant={v[status]}>
      <Icon data-icon="inline-start" /> {t(status)}
    </Badge>
  );
}

/** The gym's "You have received" SMS shows only the last 3 digits (*********915): make them stand out. */
export function PayerPhone({ phone }: { phone: string }) {
  const shown = formatPhone(phone);
  return (
    <span className="tabular-nums">
      {shown.slice(0, -3)}
      <mark className="rounded bg-pop-100 px-0.5 font-bold text-pop-950 dark:bg-pop-900 dark:text-pop-50">
        {shown.slice(-3)}
      </mark>
    </span>
  );
}

function CopyRef({ value }: { value: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      aria-label="Copy"
      className="text-muted-foreground hover:text-foreground"
      onClick={() =>
        void navigator.clipboard?.writeText(value).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1200);
        })
      }
    >
      {done ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
    </button>
  );
}

function similarText(
  ids: string[],
  byId: Map<string, PaymentClaim>,
  t: ReturnType<typeof useTranslations<'claims'>>,
) {
  const names = [...new Set(ids.map((id) => byId.get(id)?.member.fullName).filter(Boolean))].join(', ');
  return names ? t('similarNames', { names }) : t('similar', { count: ids.length });
}

function decisionError(err: unknown, t: ReturnType<typeof useTranslations<'claims'>>) {
  if (!err) return undefined;
  if (isApiError(err) && (err.code === 'CLAIM_DECIDED' || err.code === 'CLAIM_BUSY'))
    return t(`errors.${err.code}`);
  return errorMessage(err);
}

function ConfirmDialog({
  claim: c,
  currency,
  timezone,
  onClose,
}: {
  claim: PaymentClaim;
  currency: string;
  timezone: string;
  onClose: () => void;
}) {
  const t = useTranslations('claims');
  const tc = useTranslations('common');
  const { confirm } = useClaimDecisions();
  const [amount, setAmount] = useState<number | null>(c.amount);
  const [reference, setReference] = useState('');
  const [notify, setNotify] = useState(true);
  // RENEW: another start day than the member chose (e.g. theirs got taken meanwhile)
  const [startDate, setStartDate] = useState<string | null>(null);
  const overlap = isApiError(confirm.error) && confirm.error.code === 'OVERLAP';
  const [picking, setPicking] = useState(false);
  const showPicker = c.kind === 'RENEW' && (picking || overlap);
  const preview = useSalePreview(
    c.member.id,
    showPicker && (c.priceOptionId || c.planId)
      ? {
          priceOptionId: c.priceOptionId ?? undefined,
          planId: c.priceOptionId ? undefined : (c.planId ?? undefined),
          startMode: 'CUSTOM',
          startDate: startDate ?? c.startDate ?? undefined,
        }
      : null,
  );
  const p = preview.data;
  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t('confirmTitle', { name: c.member.fullName })}
      description={c.kind === 'RENEW' ? t('confirmRenew', { plan: c.planName ?? '' }) : t('confirmBalance')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            disabled={!amount}
            loading={confirm.isPending}
            onClick={() =>
              confirm.mutate(
                {
                  id: c.id,
                  body: {
                    amount: amount !== c.amount ? (amount ?? undefined) : undefined,
                    reference: reference.trim() || undefined,
                    notify,
                    startDate: startDate ?? undefined,
                  },
                },
                {
                  onSuccess: () => {
                    toast.success(t('confirmed', { name: c.member.fullName }));
                    onClose();
                  },
                },
              )
            }
          >
            {t('confirm')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="space-y-1 rounded-xl bg-muted/50 p-3 text-body">
          {c.reference ? (
            <p>{t('checkRef', { ref: c.reference, method: PAYMENT_METHOD_LABELS[c.method] })}</p>
          ) : (
            <p>{t('checkTransfer', { method: PAYMENT_METHOD_LABELS[c.method] })}</p>
          )}
          <p className="text-caption text-muted-foreground">
            {formatMoney(c.amount, currency)} · {formatDateTime(c.paidAt, timezone)}
            {c.payerPhone ? (
              <>
                {' · '}
                <PayerPhone phone={c.payerPhone} />
              </>
            ) : null}
            {c.payerName ? ` · ${c.payerName}` : null}
          </p>
        </div>
        {c.creditToUse ? (
          <Alert variant="info">
            <Wallet />
            <AlertDescription>
              {t('creditOnConfirm', { credit: formatMoney(c.creditToUse, currency) })}
            </AlertDescription>
          </Alert>
        ) : null}
        <Field>
          <FieldLabel htmlFor="cc-ref">{t('gymReference')}</FieldLabel>
          <Input
            id="cc-ref"
            autoComplete="off"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder={c.reference ?? t('gymReferencePlaceholder')}
          />
          <FieldDescription>
            {c.reference ? t('gymReferenceHintHas') : t('gymReferenceHint')}
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="cc-amount">{t('amountReceived')}</FieldLabel>
          <MoneyInput id="cc-amount" currency={currency} value={amount} onChange={setAmount} />
          <FieldDescription>
            {c.kind === 'RENEW' && c.expectedAmount !== null
              ? c.creditToUse
                ? t('expectedAfterCredit', {
                    amount: formatMoney(c.expectedAmount, currency),
                    credit: formatMoney(c.creditToUse, currency),
                  })
                : t('expected', { amount: formatMoney(c.expectedAmount, currency) })
              : t('amountHint')}
          </FieldDescription>
        </Field>
        {c.kind === 'RENEW' ? (
          <Field>
            <FieldLabel>{t('starts')}</FieldLabel>
            <div className="flex flex-wrap items-center gap-2 text-body">
              <span className="font-semibold">
                {startDate
                  ? formatDate(startDate)
                  : c.startDate
                    ? t('memberChose', { date: formatDate(c.startDate) })
                    : t('startsAfter')}
              </span>
              {!showPicker ? (
                <Button type="button" variant="link" size="sm" onClick={() => setPicking(true)}>
                  {t('changeStart')}
                </Button>
              ) : null}
            </div>
            {overlap ? (
              <p className="text-caption font-semibold text-warning-soft-foreground">{t('startTaken')}</p>
            ) : null}
            {showPicker ? (
              <StartDatePicker
                value={startDate ?? c.startDate}
                onChange={setStartDate}
                taken={p?.takenRanges ?? []}
                firstFreeDate={p?.firstFreeDate}
                range={
                  p && p.startDate === (startDate ?? c.startDate)
                    ? { start: p.startDate, end: p.endDate }
                    : null
                }
              />
            ) : null}
          </Field>
        ) : null}
        <label className="flex items-center gap-3 font-semibold">
          <Switch checked={notify} onCheckedChange={setNotify} />
          {t('notify')}
        </label>
        <FormError message={overlap ? undefined : decisionError(confirm.error, t)} />
      </div>
    </ResponsiveDialog>
  );
}

function RejectDialog({ claim: c, onClose }: { claim: PaymentClaim; onClose: () => void }) {
  const t = useTranslations('claims');
  const tc = useTranslations('common');
  const { reject } = useClaimDecisions();
  const [reason, setReason] = useState('');
  const [notify, setNotify] = useState(true);
  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t('rejectTitle', { name: c.member.fullName })}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            variant="destructive"
            disabled={reason.trim().length < 3}
            loading={reject.isPending}
            onClick={() =>
              reject.mutate(
                { id: c.id, body: { reason: reason.trim(), notify } },
                {
                  onSuccess: () => {
                    toast.success(t('rejected'));
                    onClose();
                  },
                },
              )
            }
          >
            {t('reject')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Textarea
          autoFocus
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={t('rejectPlaceholder')}
          aria-label={t('rejectPlaceholder')}
        />
        <label className="flex items-center gap-3 font-semibold">
          <Switch checked={notify} onCheckedChange={setNotify} />
          {t('notifyReject')}
        </label>
        <FormError message={decisionError(reject.error, t)} />
      </div>
    </ResponsiveDialog>
  );
}
