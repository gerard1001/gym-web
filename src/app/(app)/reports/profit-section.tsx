'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { Money } from '@/components/money';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useCan } from '@/features/auth/queries';
import { useProfitReport } from '@/features/reports/queries';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { ProfitReport } from '@/shared';

const GROUPS = ['month', 'category', 'branch'] as const;
type Group = (typeof GROUPS)[number];

const chartConfig = {
  revenue: { label: 'Revenue', color: 'var(--chart-1)' },
  expenses: { label: 'Expenses', color: 'var(--chart-2)' },
} satisfies ChartConfig;

const short = (v: number) =>
  Math.abs(v) >= 1_000_000 ? `${Math.round(v / 100_000) / 10}M` : `${Math.round(v / 1000)}k`;

/** GET /reports/profit: cash in (payments − refunds) against paid expenses. */
export function ProfitSection({ from, to }: { from: string; to: string }) {
  const t = useTranslations('reports.profit');
  const canSeeExpenses = useCan('expenses.manage');
  const [groupBy, setGroupBy] = useState<Group>('month');
  const { data, isPending, isFetching } = useProfitReport({ from, to, groupBy });

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>{t('title')}</CardTitle>
          <CardDescription>{t('subtitle')}</CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={groupBy}
            onValueChange={(v) => v && setGroupBy(v as Group)}
          >
            {GROUPS.map((g) => (
              <ToggleGroupItem key={g} value={g} className="px-2.5">
                {t(`groupBy.${g}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          {canSeeExpenses ? (
            <Button asChild variant="outline" size="sm">
              <Link href={`/expenses?period=custom&from=${from}&to=${to}&status=PAID`}>
                {t('seeExpenses')}
              </Link>
            </Button>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className={cn('space-y-6 transition-opacity', isFetching && 'opacity-60')}>
        {isPending || !data ? (
          <Skeleton className="h-64" />
        ) : (
          <>
            {/* phones: one row each (label, amount); wider: three side by side */}
            <div className="grid gap-2 sm:grid-cols-3 sm:gap-3">
              <Figure label={t('revenue')} amount={data.totals.revenue} currency={data.currency} />
              <Figure label={t('expenses')} amount={data.totals.expenses} currency={data.currency} />
              <Figure label={t('profit')} amount={data.totals.profit} currency={data.currency} strong />
            </div>
            {groupBy === 'month' && data.items.length > 1 ? <MonthChart data={data} /> : null}
            <Breakdown data={data} />
          </>
        )}
      </CardContent>
    </Card>
  );
}

function MonthChart({ data }: { data: ProfitReport }) {
  const rows = data.items.map((i) => ({
    label: new Date(`${i.key}-01T00:00:00Z`).toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' }),
    revenue: i.revenue ?? 0,
    expenses: i.expenses,
  }));
  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-60 w-full">
      <BarChart data={rows} margin={{ left: 4, right: 4, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={short} />
        <ChartTooltip
          cursor={{ fill: 'var(--muted)' }}
          content={
            <ChartTooltipContent
              formatter={(value, name) => (
                <span className="flex w-full justify-between gap-4">
                  <span>{chartConfig[name as keyof typeof chartConfig]?.label ?? name}</span>
                  <span className="font-bold tabular-nums">{formatMoney(Number(value), data.currency)}</span>
                </span>
              )}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="revenue" fill="var(--color-revenue)" radius={[4, 4, 0, 0]} maxBarSize={32} />
        <Bar dataKey="expenses" fill="var(--color-expenses)" radius={[4, 4, 0, 0]} maxBarSize={32} />
      </BarChart>
    </ChartContainer>
  );
}

/**
 * Wider screens: a table. Phones: a list (the row's profit on the right, revenue and expenses
 * under its name), since four columns of "RWF …" don't fit.
 */
function Breakdown({ data }: { data: ProfitReport }) {
  const t = useTranslations('reports.profit');
  const expensesOnly = data.groupBy === 'category';
  if (!data.items.length) return <p className="text-body text-muted-foreground">{t('empty')}</p>;
  const name = (i: ProfitReport['items'][number], month: 'short' | 'long') =>
    i.key === null && data.groupBy !== 'month'
      ? data.groupBy === 'branch'
        ? t('noBranch')
        : t('noCategory')
      : data.groupBy === 'month' && i.key
        ? new Date(`${i.key}-01T00:00:00Z`).toLocaleString('en-GB', {
            month,
            year: 'numeric',
            timeZone: 'UTC',
          })
        : i.label;
  return (
    <>
      <ul className="divide-y border-y sm:hidden">
        {data.items.map((i) => {
          const amount = expensesOnly ? i.expenses : (i.profit ?? 0);
          return (
            <li key={i.key ?? 'none'} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="font-semibold">{name(i, 'short')}</p>
                {!expensesOnly ? (
                  <p className="text-caption text-muted-foreground tabular-nums">
                    <span className="whitespace-nowrap">
                      {t('revenue')} {formatMoney(i.revenue ?? 0, data.currency)}
                    </span>{' '}
                    ·{' '}
                    <span className="whitespace-nowrap">
                      {t('expenses')} {formatMoney(i.expenses, data.currency)}
                    </span>
                  </p>
                ) : null}
              </div>
              <Money
                amount={amount}
                currency={data.currency}
                className={cn(
                  'shrink-0 font-bold',
                  !expensesOnly && amount < 0 && 'text-destructive-soft-foreground',
                )}
              />
            </li>
          );
        })}
      </ul>
      <div className="max-sm:hidden">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="text-caption font-bold">{t(`column.${data.groupBy}`)}</TableHead>
              {!expensesOnly ? (
                <TableHead className="text-right text-caption font-bold">{t('revenue')}</TableHead>
              ) : null}
              <TableHead className="text-right text-caption font-bold">{t('expenses')}</TableHead>
              {!expensesOnly ? (
                <TableHead className="text-right text-caption font-bold">{t('profit')}</TableHead>
              ) : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((i) => (
              <TableRow key={i.key ?? 'none'}>
                <TableCell className="font-semibold">{name(i, 'long')}</TableCell>
                {!expensesOnly ? (
                  <TableCell className="text-right tabular-nums">
                    <Money amount={i.revenue ?? 0} currency={data.currency} />
                  </TableCell>
                ) : null}
                <TableCell className="text-right tabular-nums">
                  <Money amount={i.expenses} currency={data.currency} />
                </TableCell>
                {!expensesOnly ? (
                  <TableCell
                    className={cn(
                      'text-right font-bold tabular-nums',
                      (i.profit ?? 0) < 0 && 'text-destructive-soft-foreground',
                    )}
                  >
                    <Money amount={i.profit ?? 0} currency={data.currency} />
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}

function Figure({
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
    <div
      className={cn(
        'flex items-baseline justify-between gap-3 rounded-2xl px-4 py-3 ring-1 ring-foreground/8 sm:block sm:p-4',
        strong ? 'bg-brand-900 text-white' : 'bg-card',
      )}
    >
      <p className={cn('text-caption', strong ? 'text-white/70' : 'text-muted-foreground')}>{label}</p>
      <p
        className={cn(
          'text-title tabular-nums sm:mt-1 sm:text-h3',
          !strong && amount < 0 && 'text-destructive-soft-foreground',
        )}
      >
        <Money amount={amount} currency={currency} />
      </p>
    </div>
  );
}
