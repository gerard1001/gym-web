'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { BusyHeatmap } from '@/components/busy-heatmap';
import { BarList } from '@/components/finance-charts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import { useAttendanceReport } from '@/features/reports/queries';
import { isApiError } from '@/lib/api/errors';
import { formatDate, formatDayShort } from '@/lib/format';
import { cn } from '@/lib/utils';

const chartConfig = { visits: { label: 'Visits', color: 'var(--chart-1)' } } satisfies ChartConfig;

const hourLabel = (h: number) => `${String(h).padStart(2, '0')}:00`;

/** GET /reports/attendance: visits over the period, by hour of day and by weekday. */
export function AttendanceSection({ from, to }: { from: string; to: string }) {
  const t = useTranslations('reports.attendance');
  const { data, isPending, isFetching, error } = useAttendanceReport({ from, to });
  const tooLong = isApiError(error) && (!!error.fieldErrors.from || !!error.fieldErrors.to);

  const days = (data?.byDay ?? []).map((d) => ({ ...d, label: formatDayShort(d.date) }));
  // only the gym's open hours matter; trim empty hours at both ends
  const hours = data?.byHour ?? [];
  const first = hours.findIndex((h) => h.visits > 0);
  const last = hours.length - 1 - [...hours].reverse().findIndex((h) => h.visits > 0);
  const openHours =
    first === -1 ? [] : hours.slice(first, last + 1).map((h) => ({ ...h, label: hourLabel(h.hour) }));

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>{t('title')}</CardTitle>
          <CardDescription>{t('subtitle')}</CardDescription>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/attendance/inactive">{t('inactive')}</Link>
        </Button>
      </CardHeader>
      <CardContent className={cn('space-y-6 transition-opacity', isFetching && 'opacity-60')}>
        {tooLong ? (
          <p className="text-body text-muted-foreground">{t('tooLong')}</p>
        ) : isPending || !data ? (
          <Skeleton className="h-64" />
        ) : data.totals.visits === 0 && data.totals.refused === 0 ? (
          <p className="text-body text-muted-foreground">{t('empty')}</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Figure label={t('visits')} value={data.totals.visits} strong />
              <Figure label={t('members')} value={data.totals.members} />
              <Figure label={t('perDay')} value={Math.round(data.totals.averagePerDay * 10) / 10} />
              <Figure
                label={t('busiest')}
                value={data.totals.busiestHour === null ? '—' : hourLabel(data.totals.busiestHour)}
              />
            </div>
            {data.totals.refused ? (
              <p className="text-caption text-muted-foreground">
                {t('refused', { count: data.totals.refused })}
              </p>
            ) : null}

            <div className="space-y-2">
              <p className="overline">{t('byDay')}</p>
              <ChartContainer config={chartConfig} className="aspect-auto h-56 w-full">
                <BarChart data={days} margin={{ left: 4, right: 4, top: 8 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
                  <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
                  <ChartTooltip
                    cursor={{ fill: 'var(--muted)' }}
                    content={<ChartTooltipContent hideIndicator />}
                  />
                  <Bar dataKey="visits" fill="var(--color-visits)" radius={[3, 3, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ChartContainer>
            </div>

            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <div className="space-y-2">
                <p className="overline">{t('byHour')}</p>
                <ChartContainer config={chartConfig} className="aspect-auto h-48 w-full">
                  <BarChart data={openHours} margin={{ left: 4, right: 4, top: 8 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={12} />
                    <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
                    <ChartTooltip
                      cursor={{ fill: 'var(--muted)' }}
                      content={<ChartTooltipContent hideIndicator />}
                    />
                    <Bar dataKey="visits" fill="var(--color-visits)" radius={[3, 3, 0, 0]} maxBarSize={28} />
                  </BarChart>
                </ChartContainer>
              </div>
              <BarList
                title={t('byWeekday')}
                rows={data.byWeekday.map((d) => ({
                  label: d.day,
                  value: d.visits,
                  display: String(d.visits),
                }))}
              />
            </div>

            {data.heatmap.length ? <BusyHeatmap cells={data.heatmap} /> : null}

            {/* the same numbers as text, for screen readers (sr-only on the wrapper: a table
                ignores its 1px size and would stretch the page) */}
            <div className="sr-only">
              <table>
                <caption>
                  {t('title')} {formatDate(data.from)} – {formatDate(data.to)}
                </caption>
                <tbody>
                  {data.byDay.map((d) => (
                    <tr key={d.date}>
                      <th scope="row">{d.date}</th>
                      <td>{d.visits}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function Figure({ label, value, strong }: { label: string; value: React.ReactNode; strong?: boolean }) {
  return (
    <div
      className={cn(
        'rounded-2xl p-4 ring-1 ring-foreground/8',
        strong ? 'bg-brand-900 text-white' : 'bg-card',
      )}
    >
      <p className={cn('text-caption', strong ? 'text-white/70' : 'text-muted-foreground')}>{label}</p>
      <p className="mt-1 text-h3 tabular-nums">{value}</p>
    </div>
  );
}
