'use client';

import { Download, FileText, Layers, Receipt } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';

import { FinanceSection } from '@/components/finance-charts';
import { Money } from '@/components/money';
import { PageHeader } from '@/components/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useCan, useMe } from '@/features/auth/queries';
import type { DashboardPeriod } from '@/features/dashboard/api';
import { useDashboard } from '@/features/dashboard/queries';
import { formatDate, formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { addDays, todayInTimezone } from '@/shared';
import { useHasFeature } from '@/features/saas/queries';
import { UpgradeCard } from '@/components/plan/upgrade-card';

import { AttendanceSection } from './attendance-section';
import { ProfitSection } from './profit-section';
import { RetentionSection } from './retention-section';
import { RevenueBreakdown } from './revenue-breakdown';

const PERIODS = ['month', 'lastMonth', 'year', 'custom'] as const;
type PeriodKey = (typeof PERIODS)[number];

/** The concrete from/to for a period, in the gym's timezone. */
function rangeFor(key: PeriodKey, today: string, from: string, to: string): { from: string; to: string } {
  if (key === 'year') return { from: `${today.slice(0, 4)}-01-01`, to: today };
  if (key === 'lastMonth') {
    const lastOfPrevious = addDays(`${today.slice(0, 8)}01`, -1);
    return { from: `${lastOfPrevious.slice(0, 8)}01`, to: lastOfPrevious };
  }
  if (key === 'custom' && from && to) return { from, to };
  return { from: `${today.slice(0, 8)}01`, to: today };
}

/**
 * One period for everything: GET /dashboard (revenue, charts, receivables), plus the revenue
 * breakdown, retention and attendance reports, and links to payments, exports and invoices.
 */
export function ReportsPage() {
  const t = useTranslations('reports');
  const canView = useCan('reports.view');
  const canExportPayments = useCan('payments.view', 'reports.view');
  const advanced = useHasFeature('advanced_reports');
  const { data: me } = useMe();
  const timezone = me?.tenant?.timezone ?? 'Africa/Kigali';
  const currency = me?.tenant?.currency ?? 'RWF';
  const [params, setParams] = useQueryStates(
    {
      period: parseAsStringLiteral(PERIODS).withDefault('month'),
      from: parseAsString.withDefault(''),
      to: parseAsString.withDefault(''),
    },
    { history: 'replace' },
  );
  const range = rangeFor(params.period, todayInTimezone(timezone), params.from, params.to);
  const period: DashboardPeriod = { from: range.from, to: range.to };
  const { data, isPending, isFetching } = useDashboard(period);

  if (!canView) {
    return (
      <Alert variant="info">
        <AlertDescription>{t('noAccess')}</AlertDescription>
      </Alert>
    );
  }

  const finance = data?.finance;
  const ops = data?.ops;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={`${t('subtitle')} ${formatDate(range.from)} – ${formatDate(range.to)}`}
        actions={
          <ToggleGroup
            type="single"
            variant="outline"
            value={params.period}
            onValueChange={(v) => v && void setParams({ period: v as PeriodKey })}
            className="flex-wrap"
          >
            {PERIODS.map((p) => (
              <ToggleGroupItem key={p} value={p} className="px-3">
                {t(`periods.${p}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        }
      />
      {params.period === 'custom' ? (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="date"
            aria-label={t('from')}
            className="w-44"
            value={params.from || range.from}
            onChange={(e) => void setParams({ from: e.target.value || null })}
          />
          <span className="text-muted-foreground">–</span>
          <Input
            type="date"
            aria-label={t('to')}
            className="w-44"
            value={params.to || range.to}
            onChange={(e) => void setParams({ to: e.target.value || null })}
          />
        </div>
      ) : null}

      {isPending || !data ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : (
        <div className={cn('space-y-6 transition-opacity', isFetching && 'opacity-70')}>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {finance ? (
              <>
                <Kpi
                  label={t('kpi.received')}
                  value={<Money amount={finance.revenue.received} currency={currency} />}
                />
                <Kpi
                  label={t('kpi.refunded')}
                  value={<Money amount={finance.revenue.refunded} currency={currency} />}
                />
                <Kpi
                  label={t('kpi.net')}
                  value={<Money amount={finance.revenue.net} currency={currency} />}
                />
                <Kpi
                  label={t('kpi.expenses')}
                  value={<Money amount={finance.expenses.paid} currency={currency} />}
                />
                <Kpi
                  label={t('kpi.profit')}
                  value={<Money amount={finance.profit} currency={currency} />}
                  strong
                />
                <Kpi label={t('kpi.renewals')} value={finance.renewals} />
              </>
            ) : null}
            <Kpi label={t('kpi.newMembers')} value={data.counts.newThisPeriod} />
            <Kpi label={t('kpi.active')} value={data.counts.active} />
          </div>

          {finance ? <FinanceSection finance={finance} /> : null}

          {advanced ? (
            <ProfitSection from={range.from} to={range.to} />
          ) : (
            <UpgradeCard feature="advanced_reports" />
          )}
          <RevenueBreakdown from={range.from} to={range.to} />
          {advanced ? (
            <>
              <RetentionSection from={range.from} to={range.to} />
              <AttendanceSection from={range.from} to={range.to} />
            </>
          ) : null}

          <div className="grid items-start gap-4 lg:grid-cols-2">
            {ops ? (
              <Card>
                <CardHeader>
                  <CardTitle>{t('owed')}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  <Badge variant={ops.outstanding.total ? 'destructive' : 'neutral'} className="h-7">
                    {t('outstanding', {
                      amount: formatMoney(ops.outstanding.total, currency),
                      count: ops.outstanding.members,
                    })}
                  </Badge>
                  <Badge variant="info" className="h-7">
                    {t('invoicesOpen', {
                      count: ops.invoices.open.count,
                      amount: formatMoney(ops.invoices.open.amount, currency),
                    })}
                  </Badge>
                  {ops.invoices.overdue.count ? (
                    <Badge variant="destructive" className="h-7">
                      {t('invoicesOverdue', {
                        count: ops.invoices.overdue.count,
                        amount: formatMoney(ops.invoices.overdue.amount, currency),
                      })}
                    </Badge>
                  ) : null}
                </CardContent>
              </Card>
            ) : null}

            <Card>
              <CardHeader>
                <CardTitle>{t('tools')}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <Link href={`/payments?preset=custom&from=${range.from}&to=${range.to}`}>
                    <Receipt data-icon="inline-start" /> {t('paymentsInPeriod')}
                  </Link>
                </Button>
                {canExportPayments ? (
                  <Button asChild variant="outline">
                    <a href={`/api/payments/export.csv?from=${range.from}&to=${range.to}`} download>
                      <Download data-icon="inline-start" /> {t('paymentsCsv')}
                    </a>
                  </Button>
                ) : null}
                <Button asChild variant="outline">
                  <a href="/api/members/export.csv" download>
                    <Download data-icon="inline-start" /> {t('membersCsv')}
                  </a>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/invoices">
                    <FileText data-icon="inline-start" /> {t('invoices')}
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/members/overlaps">
                    <Layers data-icon="inline-start" /> {t('overlaps')}
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          {finance ? (
            <Card>
              <CardHeader>
                <CardTitle>{t('renewalsTitle')}</CardTitle>
              </CardHeader>
              <CardContent>
                {finance.recentRenewals.length ? (
                  <ul className="divide-y">
                    {finance.recentRenewals.map((r) => (
                      <li key={r.id} className="flex flex-wrap items-center gap-3 py-2.5">
                        <Link
                          href={`/members/${r.member.id}`}
                          className="min-w-0 flex-1 font-semibold hover:underline"
                        >
                          {r.member.fullName}
                        </Link>
                        <span className="text-caption text-muted-foreground">{r.planName}</span>
                        <Badge variant="secondary">{t(`kinds.${r.kind}`)}</Badge>
                        <span className="text-caption text-muted-foreground">{formatDate(r.createdAt)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-body text-muted-foreground">{t('noRenewals')}</p>
                )}
              </CardContent>
            </Card>
          ) : null}
        </div>
      )}
    </div>
  );
}

/** Two across on phones: a smaller amount there, and it wraps (RWF / number) rather than cut off. */
function Kpi({ label, value, strong }: { label: string; value: React.ReactNode; strong?: boolean }) {
  return (
    <div
      className={cn(
        'rounded-2xl p-3 ring-1 ring-foreground/8 sm:p-4',
        strong ? 'bg-brand-900 text-white' : 'bg-card',
      )}
    >
      <p className={cn('text-caption', strong ? 'text-white/70' : 'text-muted-foreground')}>{label}</p>
      <p className="mt-1 text-title tabular-nums sm:text-h3">{value}</p>
    </div>
  );
}
