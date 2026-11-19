'use client';

import { ArrowLeft, ChevronLeft, ChevronRight, MessageCircle, Phone, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { parseAsString, useQueryStates } from 'nuqs';

import { MonthGrid, monthRange, monthTitle, shiftMonth } from '@/components/calendar/month-grid';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/features/auth/queries';
import { useBranches } from '@/features/branches/queries';
import { useRenewalsCalendar } from '@/features/calendar/queries';
import { useCanAct } from '@/features/saas/queries';
import { formatDayShort, formatMoney, formatPhone } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type RenewalsCalendar, todayInTimezone } from '@/shared';

/**
 * Who is due when: a month of memberships ending per day, with what's expected. Pick a day to
 * call, message or renew those members.
 */
export function RenewalsPage() {
  const t = useTranslations('renewals');
  const { data: me } = useMe();
  const today = todayInTimezone(me?.tenant?.timezone ?? 'Africa/Kigali');
  const currency = me?.tenant?.currency ?? 'RWF';
  const { data: branches = [] } = useBranches();
  const [params, setParams] = useQueryStates(
    {
      month: parseAsString.withDefault(''),
      day: parseAsString.withDefault(''),
      branch: parseAsString.withDefault(''),
    },
    { history: 'replace' },
  );
  const month = params.month || today.slice(0, 7);
  const range = monthRange(month);
  const { data, isFetching } = useRenewalsCalendar({ ...range, branchId: params.branch || undefined });
  const day = params.day && params.day.startsWith(month) ? params.day : null;
  const byDate = new Map((data?.days ?? []).map((d) => [d.date, d]));
  const items = (data?.items ?? []).filter((i) => (day ? i.endDate === day : !i.renewed));

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/members">
          <ArrowLeft data-icon="inline-start" /> {t('back')}
        </Link>
      </Button>
      <PageHeader title={t('title')} description={t('subtitle')} />

      {data ? <Totals totals={data.totals} currency={currency} /> : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card>
          <CardHeader className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon-sm"
                aria-label={t('previous')}
                onClick={() => void setParams({ month: shiftMonth(month, -1), day: null })}
              >
                <ChevronLeft />
              </Button>
              <CardTitle className="min-w-36 text-center">{monthTitle(month)}</CardTitle>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label={t('next')}
                onClick={() => void setParams({ month: shiftMonth(month, 1), day: null })}
              >
                <ChevronRight />
              </Button>
            </div>
            {branches.length > 1 ? (
              <Select
                value={params.branch || 'any'}
                onValueChange={(v) => void setParams({ branch: v === 'any' ? null : v })}
              >
                <SelectTrigger className="ml-auto w-44" aria-label={t('branch')}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">{t('allBranches')}</SelectItem>
                  {branches.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
          </CardHeader>
          <CardContent className={cn('transition-opacity', isFetching && 'opacity-60')}>
            {!data ? (
              <Skeleton className="h-80" />
            ) : (
              <MonthGrid
                month={month}
                renderDay={(date) => {
                  const d = byDate.get(date);
                  const selected = date === day;
                  return (
                    <button
                      type="button"
                      onClick={() => void setParams({ day: selected ? null : date })}
                      aria-pressed={selected}
                      aria-label={`${formatDayShort(date)}: ${t('ending', { count: d?.ending ?? 0 })}`}
                      className={cn(
                        'flex aspect-square w-full flex-col justify-between rounded-lg p-1 text-left ring-1 ring-border/60 transition-colors hover:bg-muted sm:p-1.5',
                        date === today && 'ring-2 ring-primary',
                        selected && 'bg-accent ring-2 ring-primary',
                        date < today && !d?.ending && 'opacity-50',
                      )}
                    >
                      <span className="text-caption tabular-nums">{Number(date.slice(8))}</span>
                      {d?.ending ? (
                        <span className="space-y-0.5">
                          <span
                            className={cn(
                              'block rounded px-1 text-[0.6875rem] leading-4 font-bold',
                              d.notRenewed
                                ? 'bg-warning-soft text-warning-soft-foreground'
                                : 'bg-success-soft text-success-soft-foreground',
                            )}
                          >
                            {d.notRenewed ? t('cellOpen', { count: d.notRenewed }) : t('cellDone')}
                          </span>
                          {d.expectedAmount ? (
                            <span className="hidden truncate text-[0.6875rem] text-muted-foreground tabular-nums sm:block">
                              {formatMoney(d.expectedAmount, currency)}
                            </span>
                          ) : null}
                        </span>
                      ) : null}
                    </button>
                  );
                }}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{day ? formatDayShort(day) : t('notRenewedTitle')}</CardTitle>
            <p className="text-caption text-muted-foreground">{day ? t('dayHint') : t('notRenewedHint')}</p>
          </CardHeader>
          <CardContent>
            {!data ? (
              <Skeleton className="h-48" />
            ) : items.length ? (
              <ul className="divide-y">
                {items.map((i) => (
                  <RenewalRow key={i.subscriptionId} item={i} currency={currency} showDate={!day} />
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-body text-muted-foreground">
                {day ? t('nobodyThatDay') : t('allRenewed')}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Totals({ totals, currency }: { totals: RenewalsCalendar['totals']; currency: string }) {
  const t = useTranslations('renewals');
  return (
    <div className="flex flex-wrap gap-2">
      <Badge variant="secondary" className="h-7">
        {t('ending', { count: totals.ending })}
      </Badge>
      <Badge variant="success" className="h-7">
        {t('renewed', { count: totals.renewed })}
      </Badge>
      <Badge variant={totals.notRenewed ? 'warning' : 'secondary'} className="h-7">
        {t('notRenewed', { count: totals.notRenewed })}
      </Badge>
      {totals.expectedAmount !== null ? (
        <Badge variant="outline" className="h-7 tabular-nums">
          {t('expected', { amount: formatMoney(totals.expectedAmount, currency) })}
        </Badge>
      ) : null}
    </div>
  );
}

function RenewalRow({
  item: i,
  currency,
  showDate,
}: {
  item: RenewalsCalendar['items'][number];
  currency: string;
  showDate: boolean;
}) {
  const t = useTranslations('renewals');
  const canSell = useCanAct('sales', 'subscriptions.manage');
  const wa = i.member.phone.replace(/\D/g, '');
  return (
    <li className="space-y-2 py-3">
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-0 flex-1">
          <Link href={`/members/${i.member.id}`} className="font-semibold hover:underline">
            {i.member.fullName}
          </Link>
          <p className="text-caption text-muted-foreground">
            {i.planName}
            {showDate ? ` · ${t('ends', { date: formatDayShort(i.endDate) })}` : ''}
            {i.price !== null ? ` · ${formatMoney(i.price, currency)}` : ''}
          </p>
        </div>
        {i.renewed ? (
          <Badge variant="success">{t('renewedBadge')}</Badge>
        ) : (
          <Badge variant="warning">{t('notRenewedBadge')}</Badge>
        )}
      </div>
      {i.balance ? (
        <p className="text-caption font-semibold text-destructive-soft-foreground">
          {t('owes', { amount: formatMoney(i.balance, currency) })}
        </p>
      ) : null}
      {!i.renewed ? (
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <a
              href={`tel:${i.member.phone}`}
              aria-label={t('callLabel', { phone: formatPhone(i.member.phone) })}
            >
              <Phone data-icon="inline-start" /> {t('call')}
            </a>
          </Button>
          <Button asChild size="sm" variant="outline">
            <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">
              <MessageCircle data-icon="inline-start" /> {t('whatsapp')}
            </a>
          </Button>
          {canSell ? (
            <Button asChild size="sm" variant="pop">
              <Link href={`/members/${i.member.id}/sell`}>
                <ShoppingBag data-icon="inline-start" /> {t('sell')}
              </Link>
            </Button>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
