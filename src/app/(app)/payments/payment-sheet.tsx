'use client';

import { Printer, Undo2, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { Money } from '@/components/money';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { PaymentRecordBadge } from '@/components/status-badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useCan } from '@/features/auth/queries';
import { usePayment, useReversePayment } from '@/features/payments/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDate, formatDateTime } from '@/lib/format';
import { PAYMENT_METHOD_LABELS, type PaymentDetail } from '@/shared';
import { useCanAct } from '@/features/saas/queries';

import { RefundDialog } from './refund-dialog';

/** One payment: what it paid for, refunds, and (with permission) reversing it. */
export function PaymentSheet({ paymentId, onClose }: { paymentId: string | null; onClose: () => void }) {
  const t = useTranslations('payments');
  const { data: p, isPending } = usePayment(paymentId);

  return (
    <Sheet open={!!paymentId} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        {isPending || !p ? (
          <div className="space-y-4 p-4">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-40" />
          </div>
        ) : (
          <>
            <SheetHeader>
              <SheetTitle className="tabular-nums">
                {t('detailTitle', { number: p.receiptNumber })}
              </SheetTitle>
              <SheetDescription>{p.payer.name}</SheetDescription>
            </SheetHeader>
            <Detail payment={p} />
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Detail({ payment: p }: { payment: PaymentDetail }) {
  const t = useTranslations('payments');
  const canReverse = useCan('payments.reverse');
  const canRefund = useCanAct('payments', 'payments.record');
  return (
    <div className="space-y-5 px-4 pb-6">
      <div className="flex items-center justify-between">
        <Money
          amount={p.amount}
          currency={p.currency}
          className={p.status === 'REVERSED' ? 'text-h1 line-through opacity-60' : 'text-h1'}
        />
        <PaymentRecordBadge status={p.status} />
      </div>

      {p.status === 'REVERSED' ? (
        <Alert variant="destructive">
          <AlertDescription>
            {t('reversedOn', {
              date: p.reversedAt ? formatDate(p.reversedAt) : '',
              name: p.reversedBy ?? '—',
              reason: p.reversalReason ?? '',
            })}
          </AlertDescription>
        </Alert>
      ) : null}

      <dl className="space-y-2 text-body">
        <Row label={t('paidAt')} value={formatDateTime(p.paidAt)} />
        <Row label={t('method')} value={p.methodOther ?? PAYMENT_METHOD_LABELS[p.method]} />
        {p.reference ? <Row label={t('reference')} value={p.reference} /> : null}
        {p.recordedBy ? <Row label={t('recordedBy')} value={p.recordedBy} /> : null}
        {p.notes ? <Row label={t('notes')} value={p.notes} /> : null}
      </dl>

      {p.allocations.length ? (
        <div className="space-y-2">
          <Separator />
          <p className="overline">{t('allocations')}</p>
          <ul className="space-y-2">
            {p.allocations.map((a) => (
              <li key={a.id} className="flex justify-between gap-3 text-body">
                <span>
                  <span className="font-semibold">{a.planName}</span>
                  <span className="block text-caption text-muted-foreground">
                    {a.member.fullName} · {formatDate(a.startDate)} – {formatDate(a.endDate)}
                  </span>
                </span>
                <Money amount={a.amount} currency={p.currency} className="font-semibold" />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {p.unallocated > 0 ? (
        <Row label={t('unallocated')} value={<Money amount={p.unallocated} currency={p.currency} />} />
      ) : null}
      {p.refunds.length ? (
        <div className="space-y-2">
          <Separator />
          <p className="overline">{t('refunds')}</p>
          {p.refunds.map((r) => (
            <Row
              key={r.id}
              label={`${r.refundNumber} · ${r.status.toLowerCase()}`}
              value={<Money amount={r.amount} currency={p.currency} />}
            />
          ))}
        </div>
      ) : null}

      <Separator />
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <Link href={`/payments/${p.id}/receipt`}>
            <Printer data-icon="inline-start" /> {t('printReceipt')}
          </Link>
        </Button>
        {p.member ? (
          <Button asChild variant="outline">
            <Link href={`/members/${p.member.id}`}>
              <UserRound data-icon="inline-start" /> {t('openMember')}
            </Link>
          </Button>
        ) : null}
        {canRefund && p.status === 'COMPLETED' && p.refundable > 0 ? <RefundDialog payment={p} /> : null}
        {canReverse && p.status === 'COMPLETED' ? <ReverseDialog payment={p} /> : null}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-semibold">{value}</dd>
    </div>
  );
}

function ReverseDialog({ payment }: { payment: PaymentDetail }) {
  const t = useTranslations('payments');
  const tc = useTranslations('common');
  const reverse = useReversePayment();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setReason('');
      }}
      trigger={
        <Button variant="destructive">
          <Undo2 data-icon="inline-start" /> {t('reverse')}
        </Button>
      }
      title={t('reverseTitle', { number: payment.receiptNumber })}
      description={t('reverseBody')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            variant="destructive-solid"
            disabled={reason.trim().length < 3}
            loading={reverse.isPending}
            onClick={() =>
              reverse.mutate(
                { id: payment.id, reason: reason.trim() },
                {
                  onSuccess: () => {
                    setOpen(false);
                    toast.success(t('reversed'));
                  },
                },
              )
            }
          >
            {t('reverseConfirm')}
          </Button>
        </>
      }
    >
      <Field>
        <FieldLabel htmlFor="reverse-reason">{t('reverseReason')}</FieldLabel>
        <Textarea id="reverse-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
      <FormError message={reverse.error ? errorMessage(reverse.error) : undefined} />
    </ResponsiveDialog>
  );
}
