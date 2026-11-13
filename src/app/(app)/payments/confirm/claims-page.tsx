'use client';

import { ArrowLeft, Inbox, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { parseAsStringLiteral, useQueryStates } from 'nuqs';

import { PageHeader } from '@/components/page-header';
import { ClaimItem } from '@/components/payment-claims/claim-item';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useMe } from '@/features/auth/queries';
import { usePaymentClaims } from '@/features/claims/queries';
import { cn } from '@/lib/utils';

const STATUSES = ['PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'all'] as const;
type Status = (typeof STATUSES)[number];

/** "I paid" from members' pages: check each against the MoMo / bank statement, then confirm or reject. */
export function ClaimsPage() {
  const t = useTranslations('claims');
  const { data: me } = useMe();
  const timezone = me?.tenant?.timezone ?? 'Africa/Kigali';
  const currency = me?.tenant?.currency ?? 'RWF';
  const [{ status }, setParams] = useQueryStates(
    { status: parseAsStringLiteral(STATUSES).withDefault('PENDING') },
    { history: 'replace' },
  );
  const { data, isPending, isFetching } = usePaymentClaims({ status, pageSize: 100 });
  const byId = new Map((data?.items ?? []).map((c) => [c.id, c]));

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/payments">
          <ArrowLeft data-icon="inline-start" /> {t('back')}
        </Link>
      </Button>
      <PageHeader title={t('title')} description={t('subtitle')} />
      <Alert variant="info">
        <TriangleAlert />
        <AlertDescription>{t('checkFirst')}</AlertDescription>
      </Alert>

      <ToggleGroup
        type="single"
        variant="outline"
        className="flex-wrap"
        value={status}
        onValueChange={(v) => v && void setParams({ status: v === 'PENDING' ? null : (v as Status) })}
      >
        {STATUSES.map((s) => (
          <ToggleGroupItem key={s} value={s} className="px-3">
            {t(`statuses.${s}`)}
            {s === 'PENDING' && data?.pending ? <Badge variant="warning">{data.pending}</Badge> : null}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      {isPending || !data ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : !data.items.length ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Inbox />
            </EmptyMedia>
            <EmptyTitle>{status === 'PENDING' ? t('emptyPending') : t('empty')}</EmptyTitle>
            <EmptyDescription>{t('emptyBody')}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card className={cn('py-0 transition-opacity', isFetching && 'opacity-60')}>
          <ul className="divide-y">
            {data.items.map((c) => (
              <ClaimItem key={c.id} claim={c} currency={currency} timezone={timezone} byId={byId} />
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
