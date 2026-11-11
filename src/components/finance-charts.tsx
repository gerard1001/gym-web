'use client';

import { useTranslations } from 'next-intl';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { formatMoney } from '@/lib/format';
import { type DashboardFinance, PAYMENT_METHOD_LABELS, type PaymentMethod } from '@/shared';

/**
 * Revenue charts from the dashboard's `finance` block (reports.view). Shared by the dashboard
 * and the Reports page so both always look and read the same.
 */

const revenueChart = { net: { label: 'Net revenue', color: 'var(--chart-1)' } } satisfies ChartConfig;

export function FinanceSection({ finance }: { finance: DashboardFinance }) {
  const t = useTranslations('dashboard');
  const months = finance.revenueByMonth.map((m) => ({
    ...m,
    label: new Date(`${m.month}-01T00:00:00Z`).toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' }),
  }));
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>{t('revenueTitle')}</CardTitle>
          <CardDescription>{t('revenueSubtitle')}</CardDescription>
        </CardHeader>
        <CardContent>
          {months.length ? (
            <>
              <ChartContainer config={revenueChart} className="aspect-auto h-64 w-full">
                <BarChart data={months} margin={{ left: 4, right: 4, top: 8 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={44}
                    tickFormatter={(v: number) =>
                      Math.abs(v) >= 1_000_000
                        ? `${Math.round(v / 100_000) / 10}M`
                        : `${Math.round(v / 1000)}k`
                    }
                  />
                  <ChartTooltip
                    cursor={{ fill: 'var(--muted)' }}
                    content={
                      <ChartTooltipContent
                        hideIndicator
                        formatter={(value) => (
                          <span className="font-bold tabular-nums">
                            {formatMoney(Number(value), finance.currency)}
                          </span>
                        )}
                      />
                    }
                  />
                  <Bar dataKey="net" fill="var(--color-net)" radius={[4, 4, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ChartContainer>
              {/* the same numbers as text, for screen readers */}
              <table className="sr-only">
                <caption>{t('revenueTitle')}</caption>
                <tbody>
                  {months.map((m) => (
                    <tr key={m.month}>
                      <th scope="row">{m.month}</th>
                      <td>{formatMoney(m.net, finance.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <p className="text-body text-muted-foreground">{t('noData')}</p>
          )}
        </CardContent>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <BarList
          title={t('methodsTitle')}
          rows={finance.paymentMethods.map((m) => ({
            label: PAYMENT_METHOD_LABELS[m.method as PaymentMethod] ?? m.method,
            value: m.amount,
            display: formatMoney(m.amount, finance.currency),
          }))}
        />
        <BarList
          title={t('byPlanTitle')}
          rows={finance.revenueByPlan.map((p) => ({
            label: p.planName,
            value: p.net,
            display: formatMoney(p.net, finance.currency),
          }))}
        />
        <BarList
          title={t('distributionTitle')}
          rows={finance.planDistribution.map((p) => ({
            label: p.planName,
            value: p.count,
            display: String(p.count),
          }))}
        />
      </div>
    </div>
  );
}

/** Ranked horizontal bars with direct labels: one hue (magnitude), values in text ink. */
export function BarList({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; value: number; display: string }[];
}) {
  const t = useTranslations('dashboard');
  const sorted = [...rows].sort((a, b) => b.value - a.value);
  const max = Math.max(...sorted.map((r) => r.value), 1);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {sorted.length ? (
          <ul className="space-y-3">
            {sorted.map((r) => (
              <li key={r.label} className="space-y-1">
                <div className="flex justify-between gap-3 text-caption">
                  <span className="truncate font-semibold">{r.label}</span>
                  <span className="shrink-0 font-bold tabular-nums">{r.display}</span>
                </div>
                <div className="h-2 rounded-full bg-muted">
                  <div
                    className="h-2 rounded-full bg-chart-1"
                    style={{ width: `${Math.max((r.value / max) * 100, 2)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-body text-muted-foreground">{t('noData')}</p>
        )}
      </CardContent>
    </Card>
  );
}
