'use client';

import { Ban, Camera, Check, CreditCard, ImageIcon, Pencil } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { Money } from '@/components/money';
import { PaymentMethodPicker } from '@/components/payment-method-picker';
import { ResponsiveDialog } from '@/components/responsive-dialog';
import { ExpenseStatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useMe } from '@/features/auth/queries';
import { useExpenseActions } from '@/features/expenses/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDate, formatDateTime } from '@/lib/format';
import { type Expense, PAYMENT_METHOD_LABELS, type PaymentMethod, todayInTimezone } from '@/shared';

import { paidAtFor } from './paid-on';

/** One expense: what, who did what when, the receipt, and the actions `can` allows. */
export function ExpenseDetail({
  expense: e,
  onEdit,
  onClose,
}: {
  expense: Expense;
  onEdit: (current: Expense) => void;
  onClose: () => void;
}) {
  const t = useTranslations('expenses.detail');
  const { data: me } = useMe();
  const timezone = me?.tenant?.timezone ?? 'Africa/Kigali';
  const today = todayInTimezone(timezone);
  const a = useExpenseActions();
  const fileRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<'view' | 'pay' | 'void'>('view');
  const [method, setMethod] = useState<PaymentMethod>(e.paymentMethod ?? 'CASH');
  const [reference, setReference] = useState(e.reference ?? '');
  const [paidOn, setPaidOn] = useState(today);
  const [reason, setReason] = useState('');
  const [current, setCurrent] = useState(e);
  const x = current;
  const onError = (err: unknown) => toast.error(errorMessage(err));
  const done = (msg: string) => (next: Expense) => {
    setCurrent(next);
    setMode('view');
    toast.success(msg);
  };

  const rows: [string, React.ReactNode][] = [
    [t('date'), formatDate(x.expenseDate)],
    [t('category'), x.category?.name ?? '—'],
    [t('vendor'), x.vendorName ?? '—'],
    [t('branch'), x.branch?.name ?? '—'],
    [t('recordedBy'), `${x.recordedBy ?? '—'} · ${formatDateTime(x.createdAt, timezone)}`],
  ];
  if (x.approvedBy)
    rows.push([t('approvedBy'), `${x.approvedBy} · ${formatDateTime(x.approvedAt, timezone)}`]);
  if (x.paidAt)
    rows.push([
      x.status === 'PAID' ? t('paid') : t('paidByRecorder'),
      [
        x.paymentMethod ? PAYMENT_METHOD_LABELS[x.paymentMethod] : null,
        x.reference,
        formatDateTime(x.paidAt, timezone),
        x.paidBy,
      ]
        .filter(Boolean)
        .join(' · '),
    ]);
  if (x.voidedAt)
    rows.push([
      t('voided'),
      `${x.voidedBy ?? ''} · ${formatDateTime(x.voidedAt, timezone)} · ${x.voidReason ?? ''}`,
    ]);

  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={x.description}
      description={<ExpenseStatusBadge status={x.status} />}
    >
      <div className="-mx-1 space-y-4 overflow-x-hidden px-1 pb-1 md:max-h-[65dvh] md:overflow-y-auto">
        <p className="text-h2 tabular-nums">
          <Money amount={x.amount} currency={x.currency} />
        </p>
        <dl className="grid gap-x-4 gap-y-2 text-body sm:grid-cols-[9rem_1fr]">
          {rows.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-caption text-muted-foreground sm:pt-0.5">{label}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        {x.notes ? <p className="rounded-xl bg-muted/50 p-3 text-body">{x.notes}</p> : null}

        <div className="flex items-center gap-3">
          {x.receiptUrl ? (
            <a href={x.receiptUrl} target="_blank" rel="noreferrer" className="block">
              {/* eslint-disable-next-line @next/next/no-img-element -- served by the backend through /api */}
              <img
                src={x.receiptUrl}
                alt={t('receipt')}
                className="h-24 rounded-xl object-cover ring-1 ring-foreground/8"
              />
            </a>
          ) : (
            <span className="flex items-center gap-2 text-caption text-muted-foreground">
              <ImageIcon className="size-4" /> {t('noReceipt')}
            </span>
          )}
          {x.status !== 'VOID' && (x.can.edit || x.can.approve || x.can.pay) ? (
            <>
              <Button
                variant="outline"
                size="sm"
                loading={a.uploadReceipt.isPending}
                onClick={() => fileRef.current?.click()}
              >
                {a.uploadReceipt.isPending ? null : <Camera data-icon="inline-start" />}
                {x.receiptUrl ? t('replaceReceipt') : t('addReceipt')}
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                className="hidden"
                onChange={(ev) => {
                  const file = ev.target.files?.[0];
                  ev.target.value = '';
                  if (file)
                    a.uploadReceipt.mutate(
                      { id: x.id, file },
                      { onSuccess: done(t('receiptSaved')), onError },
                    );
                }}
              />
            </>
          ) : null}
        </div>

        {mode === 'pay' ? (
          <div className="space-y-3 rounded-xl bg-muted/50 p-3">
            <Field>
              <FieldLabel>{t('method')}</FieldLabel>
              <PaymentMethodPicker value={method} onChange={setMethod} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="p-ref">{t('reference')}</FieldLabel>
                <Input id="p-ref" value={reference} onChange={(ev) => setReference(ev.target.value)} />
              </Field>
              <Field>
                <FieldLabel htmlFor="p-on">{t('paidOn')}</FieldLabel>
                <Input
                  id="p-on"
                  type="date"
                  max={today}
                  value={paidOn}
                  onChange={(ev) => setPaidOn(ev.target.value)}
                />
              </Field>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setMode('view')}>
                {t('back')}
              </Button>
              <Button
                loading={a.pay.isPending}
                onClick={() =>
                  a.pay.mutate(
                    {
                      id: x.id,
                      body: {
                        method,
                        reference: reference.trim() || undefined,
                        paidAt: paidAtFor(paidOn, today, timezone),
                      },
                    },
                    { onSuccess: done(t('paidToast')), onError },
                  )
                }
              >
                {t('confirmPay')}
              </Button>
            </div>
          </div>
        ) : mode === 'void' ? (
          <div className="space-y-3 rounded-xl bg-muted/50 p-3">
            <Textarea
              autoFocus
              rows={2}
              value={reason}
              onChange={(ev) => setReason(ev.target.value)}
              placeholder={t('voidReason')}
              aria-label={t('voidReason')}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setMode('view')}>
                {t('back')}
              </Button>
              <Button
                variant="destructive"
                disabled={reason.trim().length < 3}
                loading={a.void.isPending}
                onClick={() =>
                  a.void.mutate(
                    { id: x.id, reason: reason.trim() },
                    { onSuccess: done(t('voidedToast')), onError },
                  )
                }
              >
                {t('void')}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {x.can.approve ? (
              <Button
                variant="pop"
                loading={a.approve.isPending}
                onClick={() =>
                  a.approve.mutate(x.id, {
                    onSuccess: (next) =>
                      done(next.status === 'PAID' ? t('approvedPaidToast') : t('approvedToast'))(next),
                    onError,
                  })
                }
              >
                {a.approve.isPending ? null : <Check data-icon="inline-start" />}
                {x.paidAt ? t('approvePaid') : t('approve')}
              </Button>
            ) : null}
            {x.can.pay && !(x.status === 'DRAFT' && x.paidAt) ? (
              <Button variant={x.can.approve ? 'outline' : 'pop'} onClick={() => setMode('pay')}>
                <CreditCard data-icon="inline-start" /> {t('pay')}
              </Button>
            ) : null}
            {x.can.edit ? (
              <Button
                variant="outline"
                onClick={() => {
                  onClose();
                  onEdit(x);
                }}
              >
                <Pencil data-icon="inline-start" /> {t('edit')}
              </Button>
            ) : null}
            {x.can.void ? (
              <Button variant="ghost" onClick={() => setMode('void')}>
                <Ban data-icon="inline-start" /> {t('void')}
              </Button>
            ) : null}
          </div>
        )}
      </div>
    </ResponsiveDialog>
  );
}
