'use client';

import { ArrowLeft, ArrowRight, CalendarCheck2, Layers } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { MemberAvatar } from '@/components/member-avatar';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useOverlapReport } from '@/features/subscriptions/queries';
import { formatDate, formatPhone } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { OverlapSide } from '@/shared';

/** Clean-up list: members whose live memberships cover the same days. Fixes happen on the member page. */
export function OverlapReport() {
  const t = useTranslations('overlaps');
  const tm = useTranslations('member');
  const [currentOnly, setCurrentOnly] = useState(true);
  const [includeStacked, setIncludeStacked] = useState(false);
  const { data, isPending, isFetching } = useOverlapReport({ currentOnly, includeStacked });

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/members">
          <ArrowLeft data-icon="inline-start" /> {tm('back')}
        </Link>
      </Button>
      <PageHeader title={t('title')} description={t('subtitle')} />

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <label className="flex items-center gap-2 text-caption font-semibold">
          <Switch checked={currentOnly} onCheckedChange={setCurrentOnly} />
          {t('currentOnly')}
        </label>
        <label className="flex items-center gap-2 text-caption font-semibold">
          <Switch checked={includeStacked} onCheckedChange={setIncludeStacked} />
          {t('includeStacked')}
        </label>
        {data ? (
          <p className="text-caption text-muted-foreground sm:ml-auto">
            {t('summary', { members: data.members, pairs: data.pairs })}
          </p>
        ) : null}
      </div>

      {isPending ? (
        <Skeleton className="h-48 rounded-2xl" />
      ) : !data?.items.length ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CalendarCheck2 />
            </EmptyMedia>
            <EmptyTitle>{t('emptyTitle')}</EmptyTitle>
            <EmptyDescription>{t('emptyBody')}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className={cn('space-y-3 transition-opacity', isFetching && 'opacity-60')}>
          {data.items.map(({ member, overlaps }) => (
            <li key={member.id}>
              <Card>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <MemberAvatar name={member.fullName} className="size-9" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{member.fullName}</p>
                      <p className="text-caption text-muted-foreground tabular-nums">
                        {member.memberNumber} · {formatPhone(member.phone)}
                      </p>
                    </div>
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/members/${member.id}`}>
                        {t('openMember')} <ArrowRight data-icon="inline-end" />
                      </Link>
                    </Button>
                  </div>
                  <ul className="space-y-2">
                    {overlaps.map((o) => (
                      <li key={`${o.first.id}-${o.second.id}`} className="rounded-xl bg-muted p-3">
                        <div className="grid gap-2 sm:grid-cols-2">
                          <Side side={o.first} />
                          <Side side={o.second} />
                        </div>
                        <p className="mt-2 flex flex-wrap items-center gap-2 text-caption font-semibold text-warning-soft-foreground">
                          {t('overlapDays', { days: o.days, from: formatDate(o.from), to: formatDate(o.to) })}
                          {o.current ? null : <Badge variant="neutral">{t('ended')}</Badge>}
                        </p>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Side({ side }: { side: OverlapSide }) {
  const t = useTranslations('overlaps');
  return (
    <div className="rounded-lg bg-card p-2.5 text-caption ring-1 ring-foreground/5">
      <p className="flex flex-wrap items-center gap-1.5 font-bold">
        {side.planName}
        {side.priceOptionName ? (
          <span className="font-normal text-muted-foreground">· {side.priceOptionName}</span>
        ) : null}
        {side.isStacked ? (
          <Badge variant="outline" className="h-5">
            <Layers data-icon="inline-start" /> {t('stacked')}
          </Badge>
        ) : null}
      </p>
      <p className="text-muted-foreground tabular-nums">
        {formatDate(side.startDate)} – {formatDate(side.endDate)}
      </p>
    </div>
  );
}
