'use client';

import { ArrowLeft, Check, RotateCcw, X } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { Money } from '@/components/money';
import { PageHeader } from '@/components/page-header';
import { PaymentMethodPicker } from '@/components/payment-method-picker';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useCan, useMe } from '@/features/auth/queries';
import { useDecideRefund, useRefunds } from '@/features/payments/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDateTime, formatMoney } from '@/lib/format';
import { PAYMENT_METHOD_LABELS, type PaymentMethod, REFUND_STATUSES, type Refund } from '@/shared';
import { HelpTip } from '@/components/help-tip';

const TONE = { REQUESTED: 'warning', COMPLETED: 'success', REJECTED: 'neutral' } as const;

export function RefundsList() {
  const t = useTranslations('refunds');
  const th = useTranslations('help');
  const tp = useTranslations('payments');
  const canDecide = useCan('payments.reverse');
  const timezone = useMe().data?.tenant?.timezone ?? 'Africa/Kigali';
  const [status, setStatus] = useQueryState(
    'status',
    parseAsStringLiteral([...REFUND_STATUSES, 'all'] as const).withDefault(canDecide ? 'REQUESTED' : 'all'),
  );
  const { data, isPending } = useRefunds({ status: status === 'all' ? undefined : status, pageSize: 100 });

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/payments">
          <ArrowLeft data-icon="inline-start" /> {tp('title')}
        </Link>
      </Button>
      <PageHeader
        title={
          <span className="inline-flex items-center gap-1.5">
            {t('title')} <HelpTip>{th('payments.refunds')}</HelpTip>
          </span>
        }
        description={t('subtitle')}
      />
      <ToggleGroup
        type="single"
        variant="outline"
        value={status}
        onValueChange={(v) => v && void setStatus(v as typeof status)}
        className="flex-wrap"
      >
        {REFUND_STATUSES.map((s) => (
          <ToggleGroupItem key={s} value={s} className="px-3">
            {t(`statuses.${s}`)}
          </ToggleGroupItem>
        ))}
        <ToggleGroupItem value="all" className="px-3">
          {t('all')}
        </ToggleGroupItem>
      </ToggleGroup>

      {isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : !data?.items.length ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <RotateCcw />
            </EmptyMedia>
            <EmptyTitle>{t('empty')}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card className="py-0">
          <ul className="divide-y">
            {data.items.map((r) => (
              <li key={r.id} className="space-y-2 p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-bold">
                      {r.payer.name}
                      <span className="text-caption font-normal text-muted-foreground tabular-nums">
                        {r.refundNumber} · {t('of', { receipt: r.payment.receiptNumber })}
                      </span>
                    </p>
                    <p className="text-caption text-muted-foreground">
                      {PAYMENT_METHOD_LABELS[r.method]} · {formatDateTime(r.createdAt, timezone)}
                      {r.requestedBy ? ` · ${t('requestedBy', { name: r.requestedBy })}` : ''}
                    </p>
                    <p className="text-body">{r.reason}</p>
                    {r.takenFrom.length ? (
                      <p className="text-caption text-muted-foreground">
                        {t('takenFrom', { plans: r.takenFrom.map((x) => x.planName).join(', ') })}
                      </p>
                    ) : null}
                    {r.decidedBy && r.status !== 'REQUESTED' ? (
                      <p className="text-caption text-muted-foreground">
                        {t('decidedBy', { status: t(`statuses.${r.status}`), name: r.decidedBy })}
                        {r.decisionNote ? `: ${r.decisionNote}` : ''}
                      </p>
                    ) : null}
                  </div>
                  <div className="space-y-1 text-right">
                    <Money amount={r.amount} currency={r.currency} className="block text-title" />
                    <Badge variant={TONE[r.status]}>{t(`statuses.${r.status}`)}</Badge>
                  </div>
                </div>
                {canDecide && r.status === 'REQUESTED' ? (
                  <div className="flex flex-wrap gap-2">
                    <ApproveDialog refund={r} />
                    <RejectDialog refund={r} />
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function ApproveDialog({ refund: r }: { refund: Refund }) {
  const t = useTranslations('refunds');
  const tc = useTranslations('common');
  const { approve } = useDecideRefund();
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>(r.method);
  const [reference, setReference] = useState(r.reference ?? '');
  const [note, setNote] = useState('');
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button size="sm">
          <Check data-icon="inline-start" /> {t('approve')}
        </Button>
      }
      title={t('approveTitle', { number: r.refundNumber })}
      description={t('approveBody', { amount: formatMoney(r.amount, r.currency), payer: r.payer.name })}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            loading={approve.isPending}
            onClick={() =>
              approve.mutate(
                {
                  id: r.id,
                  body: {
                    method,
                    methodOther: null,
                    reference: reference.trim() || null,
                    note: note.trim() || null,
                  },
                },
                {
                  onSuccess: () => {
                    setOpen(false);
                    toast.success(t('approved'));
                  },
                },
              )
            }
          >
            {t('approve')}
          </Button>
        </>
      }
    >
      <FieldGroup>
        <Field>
          <FieldLabel>{t('howPaid')}</FieldLabel>
          <PaymentMethodPicker value={method} onChange={setMethod} />
        </Field>
        <Field>
          <FieldLabel htmlFor="ap-ref">{t('reference')}</FieldLabel>
          <Input id="ap-ref" value={reference} onChange={(e) => setReference(e.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="ap-note">{t('note')}</FieldLabel>
          <Input id="ap-note" value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <FormError message={approve.error ? errorMessage(approve.error) : undefined} />
      </FieldGroup>
    </ResponsiveDialog>
  );
}

function RejectDialog({ refund: r }: { refund: Refund }) {
  const t = useTranslations('refunds');
  const tc = useTranslations('common');
  const { reject } = useDecideRefund();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button size="sm" variant="outline">
          <X data-icon="inline-start" /> {t('reject')}
        </Button>
      }
      title={t('rejectTitle', { number: r.refundNumber })}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            variant="destructive-solid"
            disabled={reason.trim().length < 3}
            loading={reject.isPending}
            onClick={() =>
              reject.mutate(
                { id: r.id, reason: reason.trim() },
                {
                  onSuccess: () => {
                    setOpen(false);
                    toast.success(t('rejected'));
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
      <Field>
        <FieldLabel htmlFor="rj-reason">{t('rejectReason')}</FieldLabel>
        <Textarea id="rj-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
      <FormError message={reject.error ? errorMessage(reject.error) : undefined} />
    </ResponsiveDialog>
  );
}
