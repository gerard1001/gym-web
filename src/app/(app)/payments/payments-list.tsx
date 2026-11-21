'use client';

import { ChevronLeft, ChevronRight, HandCoins, Info, Receipt, RotateCcw, Search, X } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { parseAsBoolean, parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useRef, useState } from 'react';

import { Money } from '@/components/money';
import { PageHeader } from '@/components/page-header';
import { PaymentRecordBadge } from '@/components/status-badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useMe } from '@/features/auth/queries';
import { usePaymentClaims } from '@/features/claims/queries';
import { usePayments, useRefunds } from '@/features/payments/queries';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import {
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  type PaymentListItem,
  type PaymentTotals,
  addDays,
  todayInTimezone,
} from '@/shared';
import { useCanAct } from '@/features/saas/queries';

import { PaymentSheet } from './payment-sheet';

const PAGE_SIZE = 25;
const PRESETS = ['today', 'week', 'month', 'custom'] as const;

const listParams = {
  preset: parseAsStringLiteral(PRESETS).withDefault('today'),
  from: parseAsString.withDefault(''),
  to: parseAsString.withDefault(''),
  method: parseAsStringLiteral(PAYMENT_METHODS),
  q: parseAsString.withDefault(''),
  reversed: parseAsBoolean.withDefault(true),
  page: parseAsInteger.withDefault(1),
  payment: parseAsString,
};

/** The date range for a preset, in the gym's timezone (weeks start on Monday). */
function rangeFor(preset: (typeof PRESETS)[number], today: string, from: string, to: string) {
  if (preset === 'today') return { from: today, to: today };
  if (preset === 'week') {
    const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday = 0
    return { from: addDays(today, -weekday), to: today };
  }
  if (preset === 'month') return { from: `${today.slice(0, 8)}01`, to: today };
  return { from: from || undefined, to: to || undefined };
}

export function PaymentsList() {
  const t = useTranslations('payments');
  const tr = useTranslations('refunds');
  const { data: me } = useMe();
  // managers see how many refund requests wait for them
  const canDecide = me?.permissions.includes('payments.reverse') ?? false;
  const tc = useTranslations('claims');
  const canRecord = useCanAct('payments', 'payments.record');
  const toConfirm = usePaymentClaims({ status: 'PENDING', pageSize: 1 }, canRecord).data?.pending ?? 0;
  const waiting = useRefunds({ status: 'REQUESTED', pageSize: 1 }, canDecide).data?.total ?? 0;
  const timezone = me?.tenant?.timezone ?? 'Africa/Kigali';
  const currency = me?.tenant?.currency ?? 'RWF';
  const [params, setParams] = useQueryStates(listParams, { history: 'replace', scroll: false });
  const range = rangeFor(params.preset, todayInTimezone(timezone), params.from, params.to);

  const { data, isPending, isFetching } = usePayments({
    ...range,
    method: params.method ?? undefined,
    q: params.q || undefined,
    includeReversed: params.reversed ? 'true' : 'false',
    page: params.page,
    pageSize: PAGE_SIZE,
  });
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const links = (
    <>
      <Button asChild variant="outline">
        <Link href="/payments/confirm">
          <HandCoins data-icon="inline-start" /> {tc('link')}
          {toConfirm ? <Badge variant="warning">{toConfirm}</Badge> : null}
        </Link>
      </Button>
      <Button asChild variant="outline">
        <Link href="/payments/refunds">
          <RotateCcw data-icon="inline-start" /> {tr('link')}
          {waiting ? <Badge variant="warning">{tr('waiting', { count: waiting })}</Badge> : null}
        </Link>
      </Button>
    </>
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={<div className="hidden gap-2 sm:flex">{links}</div>}
      />
      {/* phones: the links in one row that scrolls sideways, not stacked */}
      <div className="-mx-4 -mt-2 scroll-row flex gap-2 px-4 *:shrink-0 sm:hidden">{links}</div>

      {data ? (
        <Totals totals={data.totals} currency={currency} loading={isFetching} />
      ) : (
        <Skeleton className="h-24 rounded-2xl" />
      )}

      <div data-slot="card" className="overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/8">
        <div className="space-y-3 border-b p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SearchBox value={params.q} onSearch={(q) => void setParams({ q: q || null, page: 1 })} />
            {/* period, method and reversed: one row that scrolls sideways on phones */}
            <div className="-mx-4 scroll-row flex items-center gap-2 px-4 *:shrink-0 sm:mx-0 sm:flex-1 sm:flex-wrap sm:overflow-visible sm:px-0">
              <ToggleGroup
                type="single"
                variant="outline"
                value={params.preset}
                onValueChange={(v) => v && void setParams({ preset: v as (typeof PRESETS)[number], page: 1 })}
              >
                {PRESETS.map((p) => (
                  <ToggleGroupItem key={p} value={p} className="px-3">
                    {t(`presets.${p}`)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <Select
                value={params.method ?? 'any'}
                onValueChange={(v) =>
                  void setParams({ method: v === 'any' ? null : (v as typeof params.method), page: 1 })
                }
              >
                <SelectTrigger
                  className={cn('w-auto sm:w-48', params.method && 'border-primary bg-accent')}
                  aria-label={t('method')}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">{t('allMethods')}</SelectItem>
                  {PAYMENT_METHODS.map((m) => (
                    <SelectItem key={m} value={m}>
                      {PAYMENT_METHOD_LABELS[m]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <label className="flex h-9 items-center gap-2 pr-1 text-caption font-semibold whitespace-nowrap sm:ml-auto">
                <Switch
                  checked={params.reversed}
                  onCheckedChange={(v) => void setParams({ reversed: v ? null : false, page: 1 })}
                />
                {t('includeReversed')}
              </label>
            </div>
          </div>
          {params.preset === 'custom' ? (
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-end sm:gap-3">
              <label className="min-w-0 space-y-1">
                <span className="block text-caption font-semibold text-muted-foreground">{t('from')}</span>
                <Input
                  type="date"
                  className="w-full min-w-0 sm:w-44"
                  value={params.from}
                  max={params.to || undefined}
                  onChange={(e) => void setParams({ from: e.target.value || null, page: 1 })}
                />
              </label>
              <label className="min-w-0 space-y-1">
                <span className="block text-caption font-semibold text-muted-foreground">{t('to')}</span>
                <Input
                  type="date"
                  className="w-full min-w-0 sm:w-44"
                  value={params.to}
                  min={params.from || undefined}
                  onChange={(e) => void setParams({ to: e.target.value || null, page: 1 })}
                />
              </label>
            </div>
          ) : null}
        </div>

        {isPending ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
        ) : total === 0 ? (
          <Empty className="py-14">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Receipt />
              </EmptyMedia>
              <EmptyTitle>{t('emptyTitle')}</EmptyTitle>
              <EmptyDescription>{t('emptyBody')}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className={cn('transition-opacity', isFetching && 'opacity-60')}>
            <PaymentsTable
              payments={data?.items ?? []}
              timezone={timezone}
              onOpen={(id) => void setParams({ payment: id })}
            />
          </div>
        )}

        {total > 0 ? (
          <div className="flex items-center justify-end gap-2 border-t px-4 py-3">
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Previous page"
              disabled={params.page <= 1}
              onClick={() => void setParams({ page: params.page - 1 })}
            >
              <ChevronLeft />
            </Button>
            <span className="text-caption font-semibold tabular-nums">
              {params.page} / {pages}
            </span>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Next page"
              disabled={params.page >= pages}
              onClick={() => void setParams({ page: params.page + 1 })}
            >
              <ChevronRight />
            </Button>
          </div>
        ) : null}
      </div>

      <PaymentSheet paymentId={params.payment} onClose={() => void setParams({ payment: null })} />
    </div>
  );
}

function Totals({
  totals,
  currency,
  loading,
}: {
  totals: PaymentTotals;
  currency: string;
  loading: boolean;
}) {
  const t = useTranslations('payments');
  return (
    <div className={cn('space-y-3 transition-opacity', loading && 'opacity-60')}>
      <div className="-mx-4 scroll-row flex snap-x snap-mandatory scroll-px-4 gap-3 px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0">
        {(['received', 'refunded', 'net'] as const).map((k) => (
          <div
            key={k}
            className="shrink-0 snap-start rounded-2xl bg-card px-4 py-3 ring-1 ring-foreground/8 sm:p-4"
          >
            <p className="text-caption text-muted-foreground">{t(`totals.${k}`)}</p>
            <Money
              amount={totals[k]}
              currency={currency}
              className="mt-0.5 block text-title whitespace-nowrap sm:mt-1 sm:text-h3"
            />
          </div>
        ))}
      </div>
      {totals.scope === 'today' ? (
        <Alert variant="info">
          <Info />
          <AlertDescription>{t('todayOnly')}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}

function SearchBox({ value, onSearch }: { value: string; onSearch: (q: string) => void }) {
  const t = useTranslations('payments');
  const [text, setText] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const change = (next: string) => {
    setText(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onSearch(next.trim()), 300);
  };
  return (
    <InputGroup className="sm:max-w-sm">
      <InputGroupAddon>
        <Search />
      </InputGroupAddon>
      <InputGroupInput
        type="search"
        value={text}
        onChange={(e) => change(e.target.value)}
        placeholder={t('searchPlaceholder')}
        aria-label={t('searchPlaceholder')}
      />
      {text ? (
        <InputGroupAddon align="inline-end">
          <InputGroupButton size="icon-xs" aria-label="Clear" onClick={() => change('')}>
            <X />
          </InputGroupButton>
        </InputGroupAddon>
      ) : null}
    </InputGroup>
  );
}

function PaymentsTable({
  payments,
  timezone,
  onOpen,
}: {
  payments: PaymentListItem[];
  timezone: string;
  onOpen: (id: string) => void;
}) {
  const t = useTranslations('payments');
  return (
    <>
      <Table className="hidden md:table">
        <TableHeader className="bg-muted/60">
          <TableRow className="hover:bg-transparent">
            <TableHead className="h-10 px-4 text-caption font-bold">{t('columns.receipt')}</TableHead>
            <TableHead className="text-caption font-bold">{t('columns.payer')}</TableHead>
            <TableHead className="text-caption font-bold">{t('columns.for')}</TableHead>
            <TableHead className="text-caption font-bold">{t('columns.method')}</TableHead>
            <TableHead className="text-caption font-bold">{t('columns.date')}</TableHead>
            <TableHead className="text-right text-caption font-bold">{t('columns.amount')}</TableHead>
            <TableHead className="px-4 text-caption font-bold">{t('columns.status')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {payments.map((p) => (
            <TableRow key={p.id} className="relative cursor-pointer" onClick={() => onOpen(p.id)}>
              <TableCell className="px-4 py-3 font-semibold tabular-nums">
                <button
                  type="button"
                  onClick={() => onOpen(p.id)}
                  className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
                >
                  {p.receiptNumber}
                </button>
              </TableCell>
              <TableCell className="max-w-48 truncate font-semibold">{p.payer.name}</TableCell>
              <TableCell className="max-w-44 truncate text-muted-foreground">{p.planName ?? '—'}</TableCell>
              <TableCell>{PAYMENT_METHOD_LABELS[p.method]}</TableCell>
              <TableCell className="text-caption tabular-nums">
                {formatDateTime(p.paidAt, timezone)}
              </TableCell>
              <TableCell
                className={cn('text-right font-bold', p.status === 'REVERSED' && 'line-through opacity-60')}
              >
                <Money amount={p.amount} currency={p.currency} />
              </TableCell>
              <TableCell className="px-4">
                <PaymentRecordBadge status={p.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <ul className="divide-y md:hidden">
        {payments.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onOpen(p.id)}
              className="flex w-full items-start gap-3 p-4 text-left active:bg-muted"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{p.payer.name}</p>
                <p className="truncate text-caption text-muted-foreground">
                  {p.receiptNumber} · {PAYMENT_METHOD_LABELS[p.method]} · {formatDateTime(p.paidAt, timezone)}
                </p>
              </div>
              <div className="space-y-1 text-right">
                <Money
                  amount={p.amount}
                  currency={p.currency}
                  className={cn('block font-bold', p.status === 'REVERSED' && 'line-through opacity-60')}
                />
                {p.status === 'REVERSED' ? <PaymentRecordBadge status={p.status} /> : null}
              </div>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
