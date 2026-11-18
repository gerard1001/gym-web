'use client';

import { useTranslations } from 'next-intl';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from 'recharts';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type DashboardFinance, PAYMENT_METHOD_LABELS, type PaymentMethod } from '@/shared';

/**
 * Revenue charts from the dashboard's `finance` block (reports.view). Shared by the dashboard
 * and the Reports page so both always look and read the same.
 */

const revenueChart = { net: { label: 'Net revenue', color: 'var(--chart-1)' } } satisfies ChartConfig;

export function FinanceSection({ finance }: { finance: DashboardFinance }) {
  const t = useTranslations('dashboard');
  // a plan keeps its colour in both plan cards: ordered by members, then by revenue
  const planOrder = [
    ...new Set([
      ...[...finance.planDistribution].sort((a, b) => b.count - a.count).map((p) => p.planName),
      ...[...finance.revenueByPlan].sort((a, b) => b.net - a.net).map((p) => p.planName),
    ]),
  ];
  const planSlot = (name: string) => planOrder.indexOf(name);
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
        <ShareCard
          title={t('methodsTitle')}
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
          slotOf={(key) => METHOD_SLOTS.indexOf(key as PaymentMethod)}
        />
        <ShareCard
          title={t('byPlanTitle')}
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
          slotOf={planSlot}
        />
        <ShareCard
          title={t('distributionTitle')}
          total={String(finance.planDistribution.reduce((sum, p) => sum + p.count, 0))}
          totalLabel={t('activeTotal')}
          rows={finance.planDistribution.map((p) => ({
            key: p.planName,
            label: p.planName,
            value: p.count,
            display: String(p.count),
          }))}
          slotOf={planSlot}
        />
      </div>
    </div>
  );
}

/** Payment methods always wear the same colour (MoMo first: the most common in Rwanda). */
const METHOD_SLOTS: PaymentMethod[] = ['MTN_MOMO', 'CASH', 'BANK_TRANSFER', 'AIRTEL_MONEY', 'CARD'];

const SERIES = [1, 2, 3, 4, 5].map((n) => ({ bg: `bg-series-${n}`, fill: `var(--series-${n})` }));

interface ShareRow {
  key: string;
  label: string;
  value: number;
  display: string;
}

/**
 * Parts of a whole: a donut with the total in the middle, then each part with its colour, value
 * and share. Colour follows the thing (a plan is the same colour in every card), never its rank;
 * anything without one of the 5 colours is folded into "Other" in neutral grey.
 */
export function ShareCard({
  title,
  total,
  totalLabel,
  rows,
  slotOf,
}: {
  title: string;
  /** In the middle of the donut. */
  total: string;
  /** Above the total; default "Received". */
  totalLabel?: string;
  rows: ShareRow[];
  /** 0–4 = that series colour; anything else goes to "Other". */
  slotOf: (key: string) => number;
}) {
  const t = useTranslations('dashboard');
  const sum = rows.reduce((s, r) => s + Math.max(r.value, 0), 0);
  const coloured = rows
    .filter((r) => r.value > 0 && slotOf(r.key) >= 0 && slotOf(r.key) < SERIES.length)
    .sort((a, b) => b.value - a.value);
  const rest = rows.filter((r) => r.value > 0 && !coloured.includes(r));
  const parts = [
    ...coloured.map((r) => ({ ...r, color: SERIES[slotOf(r.key)]!.bg, fill: SERIES[slotOf(r.key)]!.fill })),
    ...(rest.length
      ? [
          {
            key: '__other',
            label: rest.length === 1 ? rest[0]!.label : t('otherShare', { count: rest.length }),
            value: rest.reduce((s, r) => s + r.value, 0),
            display: rest.length === 1 ? rest[0]!.display : null,
            color: 'bg-series-other',
            fill: 'var(--series-other)',
          },
        ]
      : []),
  ];
  const pct = (v: number) => (sum ? Math.round((v / sum) * 100) : 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {sum ? (
          <>
            <div className="relative mx-auto size-44">
              <ChartContainer config={{}} className="aspect-square size-44">
                <PieChart>
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        hideLabel
                        hideIndicator
                        formatter={(_value, _name, item) => {
                          const part = item.payload as (typeof parts)[number];
                          return (
                            <span className="flex flex-col">
                              <span className="font-semibold">{part.label}</span>
                              <span className="tabular-nums">
                                {part.display ? `${part.display} · ` : ''}
                                {pct(part.value)}%
                              </span>
                            </span>
                          );
                        }}
                      />
                    }
                  />
                  <Pie
                    data={parts}
                    dataKey="value"
                    nameKey="label"
                    innerRadius="70%"
                    outerRadius="100%"
                    startAngle={90}
                    endAngle={-270}
                    stroke="var(--card)"
                    strokeWidth={2}
                    isAnimationActive={false}
                  >
                    {parts.map((p) => (
                      <Cell key={p.key} fill={p.fill} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              {/* the whole, in the hole */}
              <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
                <span className="text-caption text-muted-foreground">{totalLabel ?? t('receivedTotal')}</span>
                <span className="max-w-28 text-title leading-tight font-bold tabular-nums">{total}</span>
              </div>
            </div>
            <ul className="space-y-2.5">
              {parts.map((p) => (
                <li key={p.key} className="flex items-center gap-2.5 text-caption">
                  <span className={cn('size-2.5 shrink-0 rounded-[3px]', p.color)} aria-hidden />
                  <span className="min-w-0 flex-1 truncate font-semibold">{p.label}</span>
                  {p.display ? <span className="shrink-0 font-bold tabular-nums">{p.display}</span> : null}
                  <span className="w-10 shrink-0 text-right text-muted-foreground tabular-nums">
                    {pct(p.value)}%
                  </span>
                </li>
              ))}
            </ul>
          </>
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
