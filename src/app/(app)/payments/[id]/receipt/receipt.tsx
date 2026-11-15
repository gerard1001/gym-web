'use client';

import { ArrowLeft, Printer } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useReceipt } from '@/features/payments/queries';
import { formatDate, formatMoney, formatPhone } from '@/lib/format';
import { cn } from '@/lib/utils';
import { accentFor } from '@/lib/brand-color';

/** Printable receipt (A5/A4 or an 80 mm receipt printer; the shell is hidden when printing). */
export function Receipt() {
  const t = useTranslations('receipt');
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: r, isPending } = useReceipt(id);

  if (isPending || !r) return <Skeleton className="mx-auto h-[36rem] max-w-md rounded-2xl" />;
  const reversed = r.status === 'REVERSED';

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className="flex justify-between gap-2 print:hidden">
        <Button variant="ghost" size="sm" className="-ml-2" onClick={() => router.back()}>
          <ArrowLeft data-icon="inline-start" /> {t('back')}
        </Button>
        <Button onClick={() => window.print()}>
          <Printer data-icon="inline-start" /> {t('print')}
        </Button>
      </div>

      <article
        className="relative overflow-hidden rounded-2xl bg-white p-6 pt-8 text-neutral-950 ring-1 ring-foreground/8 [print-color-adjust:exact] print:rounded-none print:p-0 print:pt-4 print:ring-0"
        // the gym's colour (or tangerine when white text wouldn't read on it)
        style={{ '--doc-accent': accentFor(r.gym.brandColor) } as React.CSSProperties}
      >
        <span aria-hidden className="absolute inset-x-0 top-0 h-2 bg-[var(--doc-accent)]" />
        {reversed ? (
          <p
            aria-hidden
            className="pointer-events-none absolute inset-0 grid -rotate-12 place-items-center text-6xl font-black text-destructive/20"
          >
            {t('reversed')}
          </p>
        ) : null}

        <header className="space-y-1 border-b border-dashed border-neutral-300 pb-4 text-center">
          {r.gym.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- prints reliably without the image optimizer
            <img src={r.gym.logoUrl} alt="" className="mx-auto mb-2 h-12 w-auto" />
          ) : null}
          <h1 className="text-h3">{r.gym.name}</h1>
          {r.gym.address ? <p className="text-caption">{r.gym.address}</p> : null}
          <p className="text-caption">
            {formatPhone(r.gym.phone)} · {r.gym.email}
          </p>
        </header>

        <section className="space-y-1 border-b border-dashed border-neutral-300 py-4 text-caption">
          <p className="text-center text-title text-[var(--doc-accent)] tabular-nums">
            {t('title', { number: r.receiptNumber })}
          </p>
          <Line label={t('date')} value={formatDate(r.paidOn)} />
          <Line
            label={t('receivedFrom')}
            value={
              <>
                {r.payer.name}
                {r.payer.type === 'MEMBER' ? ` · ${r.payer.memberNumber}` : null}
              </>
            }
          />
          <Line label={t('method')} value={r.method} />
          {r.reference ? <Line label={t('reference')} value={r.reference} /> : null}
          {r.branch ? <Line label={t('branch')} value={r.branch} /> : null}
        </section>

        <section className="space-y-2 border-b border-dashed border-neutral-300 py-4">
          {r.lines.map((line, i) => (
            <div key={i} className="flex justify-between gap-4 text-caption">
              <div>
                <p className="font-bold">{line.description}</p>
                <p className="text-neutral-600">{[line.member, line.period].filter(Boolean).join(' · ')}</p>
              </div>
              <p className="font-bold tabular-nums">{line.amountLabel}</p>
            </div>
          ))}
          {r.creditKept > 0 ? (
            <Line label={t('creditKept')} value={formatMoney(r.creditKept, r.currency)} />
          ) : null}
          {r.refunded > 0 ? (
            <Line label={t('refunded')} value={`− ${formatMoney(r.refunded, r.currency)}`} />
          ) : null}
        </section>

        <section className="space-y-3 pt-4 text-center">
          <div className={cn('flex items-baseline justify-between', reversed && 'line-through')}>
            <span className="text-title">{t('total')}</span>
            <span className="text-h2 text-[var(--doc-accent)] tabular-nums">{r.totalLabel}</span>
          </div>
          {r.notes ? <p className="text-caption text-neutral-600">{r.notes}</p> : null}
          {r.receivedBy ? (
            <p className="text-caption text-neutral-600">{t('receivedBy', { name: r.receivedBy })}</p>
          ) : null}
          <p className="pt-2 text-caption font-bold">{t('thanks')}</p>
        </section>
      </article>
    </div>
  );
}

function Line({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-neutral-600">{label}</span>
      <span className="text-right font-semibold">{value}</span>
    </div>
  );
}
