'use client';

import { Check, Copy, Landmark, Phone, Smartphone } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { formatMoney, formatPhone } from '@/lib/format';
import type { SaasPayTo } from '@/shared';

function CopyButton({ value, label }: { value: string; label: string }) {
  const t = useTranslations('portal.pay');
  const [done, setDone] = useState(false);
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={t('copy', { what: label })}
      onClick={() => {
        void navigator.clipboard?.writeText(value).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        });
      }}
    >
      {done ? <Check className="text-success" /> : <Copy />}
    </Button>
  );
}

function Row({
  icon: Icon,
  label,
  value,
  copy,
  sub,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  copy?: string;
  sub?: string | null;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-3">
      <Icon className="size-5 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <p className="text-caption text-muted-foreground">{label}</p>
        <p className="truncate font-semibold tabular-nums">{value}</p>
        {sub ? <p className="truncate text-caption text-muted-foreground">{sub}</p> : null}
      </div>
      {copy ? <CopyButton value={copy} label={label} /> : null}
    </div>
  );
}

/** How to pay the gym: MoMo pay code (with a tap-to-dial string), numbers, bank, note. */
export function PayDetails({
  payTo,
  amount,
  currency,
}: {
  /** A gym's details (member page) or GymPin's own (billing). */
  payTo: SaasPayTo;
  amount: number;
  currency: string;
}) {
  const t = useTranslations('portal.pay');
  // MTN MoMo merchant payment; # must be encoded in a tel: link
  const dial = payTo.momoPayCode ? `*182*8*1*${payTo.momoPayCode}#` : null;
  return (
    <div className="space-y-3">
      <p className="text-body">{t('send', { amount: formatMoney(amount, currency) })}</p>
      {dial ? (
        <div className="space-y-2 rounded-2xl bg-pop/15 p-4 ring-1 ring-pop/40">
          <p className="text-caption font-semibold">{t('momoCode')}</p>
          <p className="text-h2 tabular-nums">{payTo.momoPayCode}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="pop">
              <a href={`tel:${encodeURIComponent(dial)}`}>
                <Smartphone data-icon="inline-start" /> {t('dial', { code: dial })}
              </a>
            </Button>
            <CopyButton value={payTo.momoPayCode!} label={t('momoCode')} />
          </div>
          {payTo.momoPayCodeName ? (
            <p className="text-caption text-muted-foreground">{t('name', { name: payTo.momoPayCodeName })}</p>
          ) : null}
        </div>
      ) : null}
      {payTo.momoNumber ? (
        <Row
          icon={Phone}
          label={t('momoNumber')}
          value={formatPhone(payTo.momoNumber)}
          copy={payTo.momoNumber}
          sub={payTo.momoName}
        />
      ) : null}
      {payTo.airtelNumber ? (
        <Row
          icon={Phone}
          label={t('airtelNumber')}
          value={formatPhone(payTo.airtelNumber)}
          copy={payTo.airtelNumber}
          sub={payTo.airtelName}
        />
      ) : null}
      {payTo.bankAccount ? (
        <Row
          icon={Landmark}
          label={payTo.bankName ?? t('bank')}
          value={payTo.bankAccount}
          copy={payTo.bankAccount}
          sub={payTo.bankAccountName}
        />
      ) : null}
      {payTo.note ? (
        <p className="rounded-xl bg-info-soft p-3 text-body text-info-soft-foreground">{payTo.note}</p>
      ) : null}
    </div>
  );
}
