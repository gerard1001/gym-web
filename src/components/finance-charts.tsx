'use client';

import { useTranslations } from 'next-intl';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { formatMoney } from '@/lib/format';
import { type DashboardFinance, PAYMENT_METHOD_LABELS, type PaymentMethod } from '@/shared';

/**
 * Revenue charts from the dashboard's `finance` block (reports.view). Shared by the dashboard
 * and the Reports page so both always look and read the same.
 */

const revenueChart = { net: { label: 'Net revenue', color: 'var(--chart-1)' } } satisfies ChartConfig;

export function FinanceSection({
  finance,
  extra,
}: {
  finance: DashboardFinance;
  /** First in the grid under the revenue chart (the dashboard puts busiest hours there). */
  extra?: React.ReactNode;
}) {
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
          {months.length ? (
            <CardAction className="text-sm font-bold tabular-nums">
              {formatMoney(
                months.reduce((sum, m) => sum + m.net, 0),
                finance.currency,
              )}
            </CardAction>
          ) : null}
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
              {/* the same numbers as text, for screen readers (sr-only on the wrapper: a table
                ignores its 1px size and would stretch the page) */}
              <div className="sr-only">
                <table>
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
              </div>
            </>
          ) : (
            <p className="text-body text-muted-foreground">{t('noData')}</p>
          )}
        </CardContent>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {extra}
        <ShareCard
          title={t('methodsTitle')}
          description={t('methodsSubtitle')}
          total={formatMoney(
            finance.paymentMethods.reduce((sum, m) => sum + m.amount, 0),
            finance.currency,
          )}
          rows={finance.paymentMethods.map((m) => ({
            key: m.method,
            label: PAYMENT_METHOD_LABELS[m.method as PaymentMethod] ?? m.method,
            value: m.amount,
            display: formatMoney(m.amount, finance.currency),
          }))}
        />
        <ShareCard
          title={t('byPlanTitle')}
          description={t('byPlanSubtitle')}
          total={formatMoney(
            finance.revenueByPlan.reduce((sum, p) => sum + p.net, 0),
            finance.currency,
          )}
          rows={finance.revenueByPlan.map((p) => ({
            key: p.planName,
            label: p.planName,
            value: p.net,
            display: formatMoney(p.net, finance.currency),
          }))}
        />
        <ShareCard
          title={t('distributionTitle')}
          description={t('distributionSubtitle', {
            count: finance.planDistribution.reduce((sum, p) => sum + p.count, 0),
          })}
          rows={finance.planDistribution.map((p) => ({
            key: p.planName,
            label: p.planName,
            value: p.count,
            display: t('membersCount', { count: p.count }),
          }))}
        />
      </div>
    </div>
  );
}

interface ShareRow {
  key: string;
  label: string;
  value: number;
  display: string;
}

/**
 * Parts of a whole as rows: name, a bar for its share, the share and the amount. One hue (it is
 * magnitude, not categories), biggest first; easier to compare than slices of a donut.
 */
export function ShareCard({
  title,
  description,
  total,
  rows,
}: {
  title: string;
  description?: string;
  /** Top right, e.g. the money received in all. */
  total?: string;
  rows: ShareRow[];
}) {
  const t = useTranslations('dashboard');
  const parts = rows.filter((r) => r.value > 0).sort((a, b) => b.value - a.value);
  const sum = parts.reduce((s, r) => s + r.value, 0);
  const pct = (v: number) => (sum ? Math.round((v / sum) * 100) : 0);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
        {total ? <CardAction className="text-sm font-bold tabular-nums">{total}</CardAction> : null}
      </CardHeader>
      <CardContent>
        {sum ? (
          <ul>
            {parts.map((p) => (
              <li
                key={p.key}
                className="group grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)_auto] items-center gap-3 py-2 text-sm sm:grid-cols-[minmax(0,8rem)_minmax(0,1fr)_auto]"
              >
                <span className="truncate">{p.label}</span>
                <span className="h-2.5 rounded-r bg-muted" aria-hidden>
                  <span
                    className="block h-full rounded-r bg-chart-1 transition-opacity group-hover:opacity-85"
                    style={{ width: `${Math.max(pct(p.value), 1)}%` }}
                  />
                </span>
                <span className="text-right tabular-nums">
                  <b>{pct(p.value)}%</b>{' '}
                  <span className="text-caption text-muted-foreground max-sm:hidden">{p.display}</span>
                </span>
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
