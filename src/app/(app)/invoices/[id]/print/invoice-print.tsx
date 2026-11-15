'use client';

import { ArrowLeft, Printer } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useInvoiceDocument } from '@/features/invoices/queries';
import { formatDate, formatPhone } from '@/lib/format';
import { accentFor } from '@/lib/brand-color';

/** A4-friendly invoice (the app shell is hidden when printing; "Save as PDF" gives the PDF). */
export function InvoicePrint() {
  const t = useTranslations('invoices.print');
  const td = useTranslations('invoices.detail');
  const ti = useTranslations('invoices');
  const tr = useTranslations('receipt');
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: doc, isPending } = useInvoiceDocument(id);
  if (isPending || !doc) return <Skeleton className="mx-auto h-[40rem] max-w-3xl rounded-2xl" />;
  const isVoid = doc.state === 'VOID';

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex justify-between gap-2 print:hidden">
        <Button variant="ghost" size="sm" className="-ml-2" onClick={() => router.back()}>
          <ArrowLeft data-icon="inline-start" /> {tr('back')}
        </Button>
        <Button onClick={() => window.print()}>
          <Printer data-icon="inline-start" /> {tr('print')}
        </Button>
      </div>

      <article
        className="relative space-y-8 overflow-hidden rounded-2xl bg-white p-8 pt-10 text-neutral-950 ring-1 ring-foreground/8 [print-color-adjust:exact] print:rounded-none print:p-0 print:pt-4 print:ring-0"
        // the gym's colour (or tangerine when white text wouldn't read on it)
        style={{ '--doc-accent': accentFor(doc.gym.brandColor) } as React.CSSProperties}
      >
        <span aria-hidden className="absolute inset-x-0 top-0 h-2 bg-[var(--doc-accent)]" />
        {isVoid ? (
          <p
            aria-hidden
            className="pointer-events-none absolute inset-0 grid -rotate-12 place-items-center text-8xl font-black text-destructive/15"
          >
            {t('void')}
          </p>
        ) : null}
        <header className="flex flex-wrap justify-between gap-6">
          <div className="space-y-1">
            {doc.gym.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- prints reliably without the image optimizer
              <img src={doc.gym.logoUrl} alt="" className="mb-2 h-12 w-auto" />
            ) : null}
            <p className="text-h3">{doc.gym.name}</p>
            {doc.gym.address ? <p className="text-caption">{doc.gym.address}</p> : null}
            <p className="text-caption">
              {formatPhone(doc.gym.phone)} · {doc.gym.email}
            </p>
          </div>
          <div className="text-right">
            <p className="text-overline font-bold text-[var(--doc-accent)] uppercase">{t('invoice')}</p>
            <p className="text-h2 tabular-nums">{doc.invoiceNumber ?? ti('draft')}</p>
            <p className="text-caption">
              {t('issued')}: {formatDate(doc.issuedOn)}
              {doc.dueDate ? ` · ${t('due')}: ${formatDate(doc.dueDate)}` : ''}
            </p>
            {doc.period ? (
              <p className="text-caption">
                {t('period')}: {formatDate(doc.period.start)} – {formatDate(doc.period.end)}
              </p>
            ) : null}
          </div>
        </header>

        <section>
          <p className="text-overline text-neutral-500 uppercase">{t('billTo')}</p>
          <p className="font-bold">{doc.billTo.name}</p>
          <p className="text-caption text-neutral-600">
            {[
              doc.billTo.contactName,
              doc.billTo.phone && formatPhone(doc.billTo.phone),
              doc.billTo.email,
              doc.billTo.address,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </section>

        <table className="w-full text-sm">
          <thead>
            <tr className="border-b-2 border-[var(--doc-accent)] text-left text-caption text-neutral-500">
              <th className="py-2 font-semibold">{td('item')}</th>
              <th className="py-2 font-semibold">{td('member')}</th>
              <th className="py-2 text-right font-semibold">{td('lineTotal')}</th>
            </tr>
          </thead>
          <tbody>
            {doc.lines.map((l) => (
              <tr key={l.id} className="border-b border-neutral-200 align-top">
                <td className="py-2">
                  <p className="font-semibold">{l.itemName}</p>
                  {l.description ? <p className="text-caption text-neutral-600">{l.description}</p> : null}
                </td>
                <td className="py-2">{l.member?.fullName ?? '—'}</td>
                <td className="py-2 text-right font-semibold tabular-nums">{l.lineTotalLabel}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="ml-auto w-72 space-y-1 text-sm tabular-nums">
          <div className="flex justify-between">
            <dt>{td('subtotal')}</dt>
            <dd>{doc.labels.subtotal}</dd>
          </div>
          {doc.discountTotal > 0 ? (
            <div className="flex justify-between">
              <dt>{td('discount')}</dt>
              <dd>− {doc.labels.discountTotal}</dd>
            </div>
          ) : null}
          <div className="flex justify-between border-t-2 border-[var(--doc-accent)] pt-1 text-title">
            <dt>{ti('total')}</dt>
            <dd>{doc.labels.total}</dd>
          </div>
          {doc.amountPaid > 0 ? (
            <div className="flex justify-between">
              <dt>{td('paid')}</dt>
              <dd>{doc.labels.amountPaid}</dd>
            </div>
          ) : null}
          <div className="flex justify-between font-bold">
            <dt>{td('balance')}</dt>
            <dd>{doc.labels.balance}</dd>
          </div>
        </dl>

        {doc.notes ? <p className="text-caption whitespace-pre-wrap text-neutral-600">{doc.notes}</p> : null}
        <p className="text-center text-caption font-semibold">{t('thanks')}</p>
      </article>
    </div>
  );
}
