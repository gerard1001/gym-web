'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { Money } from '@/components/money';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useRevenueReport } from '@/features/reports/queries';
import { isApiError } from '@/lib/api/errors';
import { formatDate, formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import {
  PAYMENT_METHOD_LABELS,
  type PaymentMethod,
  REVENUE_GROUPINGS,
  type RevenueGrouping,
  type RevenueReport,
} from '@/shared';

const chartConfig = { net: { label: 'Net', color: 'var(--chart-1)' } } satisfies ChartConfig;

/** GET /reports/revenue: a chart over time (day/month) or a ranked table (branch/method/staff). */
export function RevenueBreakdown({ from, to }: { from: string; to: string }) {
  const t = useTranslations('reports.revenue');
  const [groupBy, setGroupBy] = useState<RevenueGrouping>('month');
  const { data, isPending, isFetching, error } = useRevenueReport({ from, to, groupBy });
  const tooLong = isApiError(error) && !!error.fieldErrors.from;

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>{t('title')}</CardTitle>
          <CardDescription>{t('subtitle')}</CardDescription>
        </div>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={groupBy}
          onValueChange={(v) => v && setGroupBy(v as RevenueGrouping)}
          className="flex-wrap"
        >
          {REVENUE_GROUPINGS.map((g) => (
            <ToggleGroupItem key={g} value={g} className="px-2.5">
              {t(`groupBy.${g}`)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </CardHeader>
      <CardContent className={cn('transition-opacity', isFetching && 'opacity-60')}>
        {tooLong ? (
          <p className="text-body text-muted-foreground">{t('tooLong')}</p>
        ) : isPending || !data ? (
          <Skeleton className="h-64" />
        ) : data.totals.payments + data.totals.refunds === 0 ? (
          <p className="text-body text-muted-foreground">{t('empty')}</p>
        ) : groupBy === 'day' || groupBy === 'month' ? (
          <TimeChart report={data} />
        ) : (
          <RankedTable report={data} />
        )}
      </CardContent>
    </Card>
  );
}

function TimeChart({ report }: { report: RevenueReport }) {
  const t = useTranslations('reports.revenue');
  // the backend's bucket keys are "YYYY-MM-DD" / "YYYY-MM": show "11" / "Nov" on the axis, full dates in tooltips
  const rows = report.items.map((i) => {
    const day = report.groupBy === 'day';
    const date = new Date(`${day ? i.key : `${i.key}-01`}T00:00:00Z`);
    return {
      ...i,
      short: day ? i.key?.slice(8) : date.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' }),
      label: day
        ? formatDate(i.key)
        : date.toLocaleString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
    };
  });
  return (
    <>
      <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
        <BarChart data={rows} margin={{ left: 4, right: 4, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="short" tickLine={false} axisLine={false} tickMargin={8} minTickGap={8} />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={44}
            tickFormatter={(v: number) =>
              Math.abs(v) >= 1_000_000 ? `${Math.round(v / 100_000) / 10}M` : `${Math.round(v / 1000)}k`
            }
          />
          <ChartTooltip
            cursor={{ fill: 'var(--muted)' }}
            content={
              <ChartTooltipContent
                hideIndicator
                labelFormatter={(_, payload) =>
                  (payload?.[0]?.payload as { label?: string } | undefined)?.label ?? ''
                }
                formatter={(value) => (
                  <span className="font-bold tabular-nums">
                    {formatMoney(Number(value), report.currency)}
                  </span>
                )}
              />
            }
          />
          <Bar dataKey="net" fill="var(--color-net)" radius={[4, 4, 0, 0]} maxBarSize={40} />
        </BarChart>
      </ChartContainer>
      {/* the numbers as text, for screen readers (sr-only on the wrapper: a table ignores
          its 1px size and would stretch the page) */}
      <div className="sr-only">
        <table>
          <caption>{t('title')}</caption>
          <tbody>
            {report.items.map((i) => (
              <tr key={i.key ?? 'none'}>
                <th scope="row">{i.label}</th>
                <td>{formatMoney(i.net, report.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function RankedTable({ report }: { report: RevenueReport }) {
  const t = useTranslations('reports.revenue');
  const label = (key: string | null, fallback: string) =>
    report.groupBy === 'branch' && key === null
      ? t('noBranch')
      : report.groupBy === 'method' && key && key in PAYMENT_METHOD_LABELS
        ? PAYMENT_METHOD_LABELS[key as PaymentMethod]
        : fallback;
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="text-caption font-bold">{t('columns.label')}</TableHead>
          <TableHead className="text-right text-caption font-bold">{t('columns.payments')}</TableHead>
          <TableHead className="text-right text-caption font-bold">{t('columns.received')}</TableHead>
          <TableHead className="text-right text-caption font-bold">{t('columns.refunded')}</TableHead>
          <TableHead className="text-right text-caption font-bold">{t('columns.net')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {report.items.map((i) => (
          <TableRow key={i.key ?? 'none'}>
            <TableCell className="font-semibold">{label(i.key, i.label)}</TableCell>
            <TableCell className="text-right tabular-nums">{i.payments}</TableCell>
            <TableCell className="text-right">
              <Money amount={i.received} currency={report.currency} />
            </TableCell>
            <TableCell className="text-right text-muted-foreground">
              <Money amount={i.refunded} currency={report.currency} />
            </TableCell>
            <TableCell className="text-right font-bold">
              <Money amount={i.net} currency={report.currency} />
            </TableCell>
          </TableRow>
        ))}
        <TableRow className="border-t-2 hover:bg-transparent">
          <TableCell className="font-bold">Σ</TableCell>
          <TableCell className="text-right font-bold tabular-nums">{report.totals.payments}</TableCell>
          <TableCell className="text-right font-bold">
            <Money amount={report.totals.received} currency={report.currency} />
          </TableCell>
          <TableCell className="text-right font-bold">
            <Money amount={report.totals.refunded} currency={report.currency} />
          </TableCell>
          <TableCell className="text-right font-bold">
            <Money amount={report.totals.net} currency={report.currency} />
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}
