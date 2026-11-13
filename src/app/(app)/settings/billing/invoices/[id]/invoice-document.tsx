'use client';

import { ArrowLeft, Printer } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { Logo } from '@/components/brand/logo';
import { PayDetails } from '@/components/pay-details';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useSaasInvoice } from '@/features/saas/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDate, formatMoney, formatPhone } from '@/lib/format';
import { site } from '@/lib/site';

import { InvoiceBadge } from '@/components/plan/plan-parts';

const RWF = 'RWF';

/** A GymPin invoice to the gym, printable (the app chrome hides when printing). */
export function InvoiceDocument() {
  const t = useTranslations('billing.document');
  const { id } = useParams<{ id: string }>();
  const { data: inv, isPending, error } = useSaasInvoice(id);

  if (isPending) return <Skeleton className="h-[40rem] rounded-2xl" />;
  if (!inv)
    return (
      <Alert variant="destructive">
        <AlertDescription>{errorMessage(error)}</AlertDescription>
      </Alert>
    );

  const row = (label: string, value: number, strong = false) => (
    <div className={strong ? 'flex justify-between border-t pt-2 font-bold' : 'flex justify-between'}>
      <span>{label}</span>
      <span className="tabular-nums">{formatMoney(value, RWF)}</span>
    </div>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/settings/billing">
            <ArrowLeft data-icon="inline-start" /> {t('back')}
          </Link>
        </Button>
        <Button variant="outline" onClick={() => window.print()}>
          <Printer data-icon="inline-start" /> {t('print')}
        </Button>
      </div>

      <article className="space-y-8 rounded-2xl bg-card p-6 ring-1 ring-border sm:p-10 print:p-0 print:ring-0">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <Logo />
          <div className="text-right">
            <p className="text-h2">{t('invoice')}</p>
            <p className="font-mono">{inv.number}</p>
            <div className="mt-1 flex justify-end">
              <InvoiceBadge invoice={inv} />
            </div>
          </div>
        </header>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-1 text-body">
            <p className="overline text-muted-foreground uppercase">{t('billedTo')}</p>
            <p className="font-semibold">{inv.billedTo.name}</p>
            {inv.billedTo.address ? <p>{inv.billedTo.address}</p> : null}
            <p>{formatPhone(inv.billedTo.phone)}</p>
            <p>{inv.billedTo.email}</p>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-body sm:justify-self-end">
            <dt className="text-muted-foreground">{t('issued')}</dt>
            <dd>{formatDate(inv.issuedOn)}</dd>
            <dt className="text-muted-foreground">{t('due')}</dt>
            <dd>{formatDate(inv.dueOn)}</dd>
            <dt className="text-muted-foreground">{t('from')}</dt>
            <dd>{site.name}</dd>
          </dl>
        </div>

        <div className="space-y-2 text-body">
          <div className="flex justify-between gap-4 border-b pb-2 font-semibold">
            <span>{t('description')}</span>
            <span>{t('amount')}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span>
              {inv.description}
              <span className="block text-caption text-muted-foreground">
                {inv.plan.name} · {formatDate(inv.periodStart)} – {formatDate(inv.periodEnd)}
              </span>
            </span>
            <span className="tabular-nums">{formatMoney(inv.subtotal, RWF)}</span>
          </div>
        </div>

        <div className="ml-auto max-w-xs space-y-1.5 text-body">
          {row(t('subtotal'), inv.subtotal)}
          {inv.discountAmount ? row(t('discount'), -inv.discountAmount) : null}
          {inv.creditApplied ? row(t('credit'), -inv.creditApplied) : null}
          {inv.vatRate ? row(t('vat', { rate: inv.vatRate }), inv.vatAmount) : null}
          {row(t('total'), inv.total, true)}
          {inv.amountPaid ? row(t('paid'), -inv.amountPaid) : null}
          {inv.status === 'OPEN' ? row(t('amountDue'), inv.amountDue, true) : null}
        </div>

        {inv.payments.length ? (
          <div className="space-y-1 text-caption">
            <p className="font-semibold">{t('payments')}</p>
            {inv.payments.map((p) => (
              <p key={p.id} className="tabular-nums">
                {formatDate(p.paidAt)} · {formatMoney(p.amount, RWF)} · {p.reference ?? p.payerPhone} ·{' '}
                {t(`paymentStatus.${p.status}`)}
              </p>
            ))}
          </div>
        ) : null}

        {inv.status === 'OPEN' ? (
          <section className="space-y-2 border-t pt-6">
            <p className="font-semibold">{t('howToPay')}</p>
            <PayDetails payTo={inv.payTo} amount={inv.amountDue} currency={RWF} />
          </section>
        ) : null}
        {inv.voidReason ? (
          <p className="text-caption text-muted-foreground">{t('void', { reason: inv.voidReason })}</p>
        ) : null}
      </article>
    </div>
  );
}
