'use client';

import { ArrowLeft, Phone, UserCheck } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { parseAsInteger, useQueryStates } from 'nuqs';

import { MemberAvatar } from '@/components/member-avatar';
import { PageHeader } from '@/components/page-header';
import { MembershipStatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useMe } from '@/features/auth/queries';
import { useInactiveMembers } from '@/features/reports/queries';
import { daysLeftLabel, formatDateTime, formatPhone } from '@/lib/format';
import { cn } from '@/lib/utils';

const DAY_OPTIONS = [7, 14, 30, 60];

/** Members whose membership covers today but who haven't come in: a call list before they lapse. */
export function InactiveMembers() {
  const t = useTranslations('attendance.inactive');
  const { data: me } = useMe();
  const timezone = me?.tenant?.timezone ?? 'Africa/Kigali';
  const [{ days }, setParams] = useQueryStates(
    { days: parseAsInteger.withDefault(14) },
    { history: 'replace' },
  );
  const { data, isPending, isFetching } = useInactiveMembers(days);

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/attendance">
          <ArrowLeft data-icon="inline-start" /> {t('back')}
        </Link>
      </Button>
      <PageHeader
        title={t('title')}
        description={data ? t('subtitle', { count: data.total, days }) : t('subtitleLoading')}
        actions={
          <ToggleGroup
            type="single"
            variant="outline"
            value={String(days)}
            onValueChange={(v) => v && void setParams({ days: Number(v) === 14 ? null : Number(v) })}
          >
            {DAY_OPTIONS.map((d) => (
              <ToggleGroupItem key={d} value={String(d)} className="px-3">
                {t('days', { count: d })}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        }
      />

      {isPending || !data ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : !data.items.length ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <UserCheck />
            </EmptyMedia>
            <EmptyTitle>{t('emptyTitle')}</EmptyTitle>
            <EmptyDescription>{t('emptyBody', { days })}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card className={cn('py-0 transition-opacity', isFetching && 'opacity-60')}>
          <ul className="divide-y">
            {data.items.map((row) => (
              <li key={row.member.id} className="flex items-center gap-3 p-4">
                <MemberAvatar name={row.member.fullName} className="size-10" />
                <Link href={`/members/${row.member.id}`} className="min-w-0 flex-1 hover:underline">
                  <span className="block truncate font-semibold">{row.member.fullName}</span>
                  <span className="block truncate text-caption text-muted-foreground">
                    {row.lastVisitAt
                      ? t('lastVisit', {
                          when: formatDateTime(row.lastVisitAt, timezone),
                          count: row.daysSinceVisit ?? 0,
                        })
                      : t('neverCame')}
                  </span>
                </Link>
                <span className="hidden text-caption text-muted-foreground md:block">
                  {row.membership.currentPlan}
                  {row.membership.daysLeft !== null ? ` · ${daysLeftLabel(row.membership.daysLeft)}` : ''}
                </span>
                <MembershipStatusBadge status={row.membership.status} className="hidden sm:inline-flex" />
                <Button asChild variant="outline" size="icon-sm" aria-label={formatPhone(row.member.phone)}>
                  <a href={`tel:${row.member.phone}`}>
                    <Phone />
                  </a>
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
