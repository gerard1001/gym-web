'use client';

import { Phone } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { MemberAvatar } from '@/components/member-avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useRetentionReport } from '@/features/reports/queries';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { RetentionSummary } from '@/shared';

const GRACE_OPTIONS = [0, 3, 7, 14, 30];
const OUTCOMES = ['onTime', 'withinGrace', 'later', 'pending', 'lapsed'] as const;

/** GET /reports/retention: did members whose membership ended come back? Plus a win-back call list. */
export function RetentionSection({ from, to }: { from: string; to: string }) {
  const t = useTranslations('reports.retention');
  const [graceDays, setGraceDays] = useState(7);
  const { data, isPending, isFetching } = useRetentionReport({ from, to, graceDays });

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>{t('title')}</CardTitle>
          <CardDescription>{t('subtitle')}</CardDescription>
        </div>
        <Select value={String(graceDays)} onValueChange={(v) => setGraceDays(Number(v))}>
          <SelectTrigger className="w-full sm:w-50" aria-label={t('grace')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {GRACE_OPTIONS.map((g) => (
              <SelectItem key={g} value={String(g)}>
                {t('grace')}: {t('graceDays', { count: g })}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent className={cn('space-y-6 transition-opacity', isFetching && 'opacity-60')}>
        {isPending || !data ? (
          <Skeleton className="h-64" />
        ) : data.totals.ended === 0 ? (
          <p className="text-body text-muted-foreground">{t('empty')}</p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-[14rem_1fr]">
              <div className="rounded-2xl bg-brand-900 p-4 text-white">
                <p className="text-caption text-white/70">{t('rate')}</p>
                <p className="text-display tabular-nums">
                  {data.totals.renewalRate === null ? '—' : `${Math.round(data.totals.renewalRate)}%`}
                </p>
                <p className="text-caption text-white/70">
                  {data.totals.renewalRate === null ? t('noRate') : t('rateHint')}
                </p>
              </div>
              <Outcomes summary={data.totals} />
            </div>

            {data.byPlan.length > 1 ? (
              <div className="space-y-2">
                <p className="overline">{t('byPlan')}</p>
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="text-caption font-bold">{t('plan')}</TableHead>
                      <TableHead className="text-right text-caption font-bold">
                        {t('outcomes.ended')}
                      </TableHead>
                      <TableHead className="text-right text-caption font-bold">
                        {t('outcomes.lapsed')}
                      </TableHead>
                      <TableHead className="text-right text-caption font-bold">{t('rate')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.byPlan.map((p) => (
                      <TableRow key={p.planName}>
                        <TableCell className="font-semibold">{p.planName}</TableCell>
                        <TableCell className="text-right tabular-nums">{p.ended}</TableCell>
                        <TableCell className="text-right tabular-nums">{p.lapsed}</TableCell>
                        <TableCell className="text-right font-bold tabular-nums">
                          {p.renewalRate === null ? '—' : `${Math.round(p.renewalRate)}%`}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : null}

            {data.notRenewed.length ? (
              <div className="space-y-2">
                <p className="overline">{t('notRenewed')}</p>
                <p className="text-caption text-muted-foreground">{t('notRenewedBody')}</p>
                <ul className="divide-y overflow-hidden rounded-xl border">
                  {data.notRenewed.map((n) => (
                    <li key={n.subscriptionId} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                      <MemberAvatar name={n.member.fullName} className="size-8" />
                      <Link href={`/members/${n.member.id}`} className="min-w-0 flex-1 hover:underline">
                        <span className="block truncate font-semibold">{n.member.fullName}</span>
                        <span className="block text-caption text-muted-foreground">
                          {n.planName} · {formatDate(n.endDate)} · {t('daysSince', { count: n.daysSinceEnd })}
                        </span>
                      </Link>
                      <Badge variant={n.outcome === 'LAPSED' ? 'destructive' : 'warning'}>
                        {t(n.outcome)}
                      </Badge>
                      <Button asChild variant="ghost" size="icon-sm" aria-label={t('call')}>
                        <a href={`tel:${n.member.phone}`}>
                          <Phone />
                        </a>
                      </Button>
                      {n.member.archivedAt ? null : (
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/members/${n.member.id}/sell`}>{t('renew')}</Link>
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function Outcomes({ summary: s }: { summary: RetentionSummary }) {
  const t = useTranslations('reports.retention');
  return (
    <div className="space-y-3 rounded-2xl bg-muted p-4">
      <p className="text-caption">
        <span className="font-bold">{s.ended}</span> {t('outcomes.ended')}
      </p>
      {/* one stacked bar of outcomes; each part is also listed with its number below */}
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden>
        {OUTCOMES.map((o) =>
          s[o] ? (
            <span
              key={o}
              style={{ flex: s[o] }}
              className={cn(
                o === 'onTime' && 'bg-success',
                o === 'withinGrace' && 'bg-success/60',
                o === 'later' && 'bg-info/60',
                o === 'pending' && 'bg-warning',
                o === 'lapsed' && 'bg-destructive/70',
              )}
            />
          ) : null,
        )}
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-caption sm:grid-cols-3">
        {OUTCOMES.map((o) => (
          <div key={o} className="flex justify-between gap-2">
            <dt className="text-muted-foreground">{t(`outcomes.${o}`)}</dt>
            <dd className="font-bold tabular-nums">{s[o]}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
