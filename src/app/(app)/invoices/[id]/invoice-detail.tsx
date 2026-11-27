'use client';

import { ArrowLeft, Ban, CreditCard, Printer, Send, Trash2, X } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { Money } from '@/components/money';
import { MoneyInput } from '@/components/money-input';
import { PageHeader } from '@/components/page-header';
import { PaymentMethodPicker } from '@/components/payment-method-picker';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { InvoiceStateBadge } from '@/components/status-badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useCan } from '@/features/auth/queries';
import { useInvoice, useInvoiceMutations } from '@/features/invoices/queries';
import { errorMessage, idempotencyKey } from '@/lib/api/errors';
import { formatDate, formatMoney, formatPhone } from '@/lib/format';
import type { InvoiceDetail, PaymentMethod } from '@/shared';
import { useCanAct } from '@/features/saas/queries';

export function InvoiceDetailPage() {
  const t = useTranslations('invoices');
  const td = useTranslations('invoices.detail');
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: inv, isPending } = useInvoice(id);
  const canManage = useCan('billing.manage');
  const canPay = useCanAct('payments', 'payments.record');
  const m = useInvoiceMutations();

  if (isPending || !inv) return <Skeleton className="h-[32rem] rounded-2xl" />;
  const draft = inv.status === 'DRAFT';
  const open = (inv.status === 'ISSUED' || inv.status === 'PARTIALLY_PAID') && inv.balance > 0;
  const billTo = inv.billingAccount ?? null;

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/invoices">
          <ArrowLeft data-icon="inline-start" /> {td('back')}
        </Link>
      </Button>
      <PageHeader
        eyebrow={<InvoiceStateBadge state={inv.state} />}
        title={inv.invoiceNumber ?? t('draft')}
        description={inv.billTo.name}
        actions={
          <>
            {draft && canManage ? (
              <>
                <IssueDialog invoice={inv} />
                <Button
                  variant="ghost"
                  loading={m.remove.isPending}
                  onClick={() =>
                    m.remove.mutate(inv.id, {
                      onSuccess: () => {
                        toast.success(td('deleted'));
                        router.replace('/invoices');
                      },
                      onError: (err) => toast.error(errorMessage(err)),
                    })
                  }
                >
                  <Trash2 data-icon="inline-start" /> {td('delete')}
                </Button>
              </>
            ) : null}
            {open && canPay ? <PayDialog invoice={inv} /> : null}
            {!draft ? (
              <Button asChild variant="outline">
                <Link href={`/invoices/${inv.id}/print`}>
                  <Printer data-icon="inline-start" /> {td('print')}
                </Link>
              </Button>
            ) : null}
            {!draft && inv.status !== 'VOID' && canManage ? <VoidDialog invoice={inv} /> : null}
          </>
        }
      />

      {inv.status === 'VOID' ? (
        <Alert variant="neutral">
          <Ban />
          <AlertDescription>{td('voided', { reason: inv.voidReason ?? '' })}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <Info label={td('billTo')}>
          <p className="font-semibold">{inv.billTo.name}</p>
          {billTo?.contactName || billTo?.contactPhone ? (
            <p className="text-caption text-muted-foreground">
              {[billTo.contactName, billTo.contactPhone && formatPhone(billTo.contactPhone)]
                .filter(Boolean)
                .join(' · ')}
            </p>
          ) : null}
        </Info>
        <Info label={td('period')}>
          <p className="font-semibold">
            {inv.periodStart || inv.periodEnd
              ? `${formatDate(inv.periodStart)} – ${formatDate(inv.periodEnd)}`
              : '—'}
          </p>
        </Info>
        <Info label={td('dueDate')}>
          <p className="font-semibold">{inv.dueDate ? formatDate(inv.dueDate) : '—'}</p>
          {inv.daysOverdue > 0 ? (
            <p className="text-caption font-semibold text-destructive-soft-foreground">
              {t('daysOverdue', { count: inv.daysOverdue })}
            </p>
          ) : null}
        </Info>
      </div>

      <Card className="py-0">
        {inv.lines.length ? (
          <Table>
            <TableHeader className="bg-muted/60">
              <TableRow className="hover:bg-transparent">
                <TableHead className="px-4 text-caption font-bold">{td('item')}</TableHead>
                <TableHead className="text-caption font-bold">{td('member')}</TableHead>
                <TableHead className="text-right text-caption font-bold">{td('lineTotal')}</TableHead>
                {draft && canManage ? <TableHead className="w-10" /> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {inv.lines.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="px-4 py-3">
                    <p className="font-semibold">{l.itemName}</p>
                    {l.description ? (
                      <p className="text-caption text-muted-foreground">{l.description}</p>
                    ) : null}
                  </TableCell>
                  <TableCell>{l.member?.fullName ?? '—'}</TableCell>
                  <TableCell className="text-right">
                    {l.discountAmount > 0 ? (
                      <Money
                        amount={l.unitPrice * l.quantity}
                        currency={inv.currency}
                        className="block text-caption text-muted-foreground line-through"
                      />
                    ) : null}
                    <Money amount={l.lineTotal} currency={inv.currency} className="font-bold" />
                  </TableCell>
                  {draft && canManage ? (
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={td('removeLine')}
                        onClick={() =>
                          m.removeLine.mutate(
                            { id: inv.id, lineId: l.id },
                            { onError: (err) => toast.error(errorMessage(err)) },
                          )
                        }
                      >
                        <X />
                      </Button>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="p-6 text-body text-muted-foreground">{td('noLines')}</p>
        )}
        <dl className="space-y-1.5 border-t p-4 text-body sm:ml-auto sm:w-80">
          <Row label={td('subtotal')} amount={inv.subtotal} currency={inv.currency} />
          {inv.discountTotal > 0 ? (
            <Row label={td('discount')} amount={-inv.discountTotal} currency={inv.currency} />
          ) : null}
          <Row label={t('total')} amount={inv.total} currency={inv.currency} strong />
          {inv.amountPaid > 0 ? (
            <Row label={td('paid')} amount={inv.amountPaid} currency={inv.currency} />
          ) : null}
          {!draft ? <Row label={td('balance')} amount={inv.balance} currency={inv.currency} strong /> : null}
        </dl>
      </Card>

      {inv.payments.length ? (
        <Card>
          <CardHeader>
            <CardTitle>{td('payments')}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {inv.payments.map((p) => (
                <li key={p.id} className="flex justify-between gap-3 py-2 text-body">
                  <span>
                    {p.receiptNumber} · {formatDate(p.paidAt)}
                  </span>
                  <Money amount={p.amount} currency={inv.currency} className="font-semibold" />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
      {inv.notes ? <p className="text-body whitespace-pre-wrap text-muted-foreground">{inv.notes}</p> : null}
    </div>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-card p-4 ring-1 ring-foreground/8">
      <p className="text-caption text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}

function Row({
  label,
  amount,
  currency,
  strong,
}: {
  label: string;
  amount: number;
  currency: string;
  strong?: boolean;
}) {
  return (
    <div className="flex justify-between gap-4">
      <dt className={strong ? 'font-bold' : 'text-muted-foreground'}>{label}</dt>
      <dd className={strong ? 'font-bold' : 'font-semibold'}>
        {amount < 0 ? '− ' : ''}
        <Money amount={Math.abs(amount)} currency={currency} />
      </dd>
    </div>
  );
}

function IssueDialog({ invoice: inv }: { invoice: InvoiceDetail }) {
  const td = useTranslations('invoices.detail');
  const tc = useTranslations('common');
  const { issue } = useInvoiceMutations();
  const [open, setOpen] = useState(false);
  const [dueDate, setDueDate] = useState(inv.dueDate ?? '');
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button disabled={!inv.lines.length}>
          <Send data-icon="inline-start" /> {td('issue')}
        </Button>
      }
      title={td('issueTitle')}
      description={td('issueBody')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            loading={issue.isPending}
            onClick={() =>
              issue.mutate(
                { id: inv.id, dueDate: dueDate || undefined },
                {
                  onSuccess: () => {
                    setOpen(false);
                    toast.success(td('issued'));
                  },
                },
              )
            }
          >
            {td('issue')}
          </Button>
        </>
      }
    >
      <Field>
        <FieldLabel htmlFor="iss-due">{td('dueDate')}</FieldLabel>
        <Input
          id="iss-due"
          type="date"
          className="max-w-xs"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />
      </Field>
      <FormError message={issue.error ? errorMessage(issue.error) : undefined} />
    </ResponsiveDialog>
  );
}

function VoidDialog({ invoice: inv }: { invoice: InvoiceDetail }) {
  const td = useTranslations('invoices.detail');
  const tc = useTranslations('common');
  const { void: voidInvoice } = useInvoiceMutations();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button variant="destructive">
          <Ban data-icon="inline-start" /> {td('void')}
        </Button>
      }
      title={td('voidTitle', { number: inv.invoiceNumber ?? '' })}
      description={td('voidBody')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            variant="destructive-solid"
            disabled={reason.trim().length < 3}
            loading={voidInvoice.isPending}
            onClick={() =>
              voidInvoice.mutate(
                { id: inv.id, reason: reason.trim() },
                {
                  onSuccess: () => {
                    setOpen(false);
                    toast.success(td('voidedToast'));
                  },
                },
              )
            }
          >
            {td('void')}
          </Button>
        </>
      }
    >
      <Field>
        <FieldLabel htmlFor="void-reason">{td('voidReason')}</FieldLabel>
        <Textarea id="void-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
      <FormError message={voidInvoice.error ? errorMessage(voidInvoice.error) : undefined} />
    </ResponsiveDialog>
  );
}

function PayDialog({ invoice: inv }: { invoice: InvoiceDetail }) {
  const td = useTranslations('invoices.detail');
  const tc = useTranslations('common');
  const { pay } = useInvoiceMutations();
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState('');
  const [amount, setAmount] = useState<number | null>(inv.balance);
  const [method, setMethod] = useState<PaymentMethod>('BANK_TRANSFER');
  const [reference, setReference] = useState('');
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setKey(idempotencyKey());
          setAmount(inv.balance);
          setReference('');
        }
        setOpen(next);
      }}
      trigger={
        <Button>
          <CreditCard data-icon="inline-start" /> {td('pay')}
        </Button>
      }
      title={td('payTitle', { number: inv.invoiceNumber ?? '' })}
      description={td('payBody', { amount: formatMoney(inv.balance, inv.currency) })}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            disabled={!amount}
            loading={pay.isPending}
            onClick={() =>
              pay.mutate(
                {
                  id: inv.id,
                  idempotencyKey: key,
                  body: {
                    amount: amount ?? 0,
                    method,
                    methodOther: null,
                    reference: reference.trim() || null,
                  },
                },
                {
                  onSuccess: (r) => {
                    setOpen(false);
                    toast.success(
                      td('paidToast', { amount: formatMoney(r.payment.amount, r.payment.currency) }),
                    );
                  },
                },
              )
            }
          >
            {td('pay')}
          </Button>
        </>
      }
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="ip-amount">{td('amountPaid')}</FieldLabel>
          <MoneyInput id="ip-amount" currency={inv.currency} value={amount} onChange={setAmount} />
        </Field>
        <PaymentMethodPicker value={method} onChange={setMethod} />
        {method !== 'CASH' ? (
          <Input
            aria-label={td('reference')}
            placeholder={td('reference')}
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
        ) : null}
        <FormError message={pay.error ? errorMessage(pay.error) : undefined} />
      </FieldGroup>
    </ResponsiveDialog>
  );
}
