'use client';

import { Building2, Clock, MapPin, Plus, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { parseAsBoolean, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useState } from 'react';

import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useMe } from '@/features/auth/queries';
import { useBranches } from '@/features/branches/queries';
import { cn } from '@/lib/utils';
import { type BranchListItem, todayInTimezone } from '@/shared';

import { BranchSheet } from './branch-sheet';

export function BranchesPage() {
  const t = useTranslations('branches');
  const [showInactive, setShowInactive] = useState(false);
  const { data: branches, isPending } = useBranches(showInactive);
  // ?branch= null = closed; 'new' = creating; otherwise the branch id. ?tab= and ?edit= let other
  // pages open a branch on a tab (Settings → Opening hours → Edit opens its hours, editing).
  const [params, setParams] = useQueryStates(
    {
      branch: parseAsString,
      tab: parseAsStringLiteral(['details', 'hours', 'closures'] as const),
      edit: parseAsBoolean,
    },
    { history: 'replace' },
  );
  const open = params.branch;
  const setOpen = (branch: string | null) => void setParams({ branch, tab: null, edit: null });

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          <>
            <label className="flex items-center gap-2 text-caption font-semibold">
              <Switch checked={showInactive} onCheckedChange={setShowInactive} />
              {t('showInactive')}
            </label>
            <Button variant="pop" onClick={() => setOpen('new')}>
              <Plus data-icon="inline-start" /> {t('add')}
            </Button>
          </>
        }
      />

      {isPending ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-48 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
        </div>
      ) : !branches?.length ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Building2 />
            </EmptyMedia>
            <EmptyTitle>{t('emptyTitle')}</EmptyTitle>
            <EmptyDescription>{t('emptyBody')}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="pop" onClick={() => setOpen('new')}>
              <Plus data-icon="inline-start" /> {t('add')}
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2">
          {branches.map((b) => (
            <BranchCard key={b.id} branch={b} onManage={() => setOpen(b.id)} />
          ))}
        </div>
      )}

      <BranchSheet
        key={open ?? ''}
        branchId={open}
        tab={params.tab ?? 'details'}
        editHours={!!params.edit}
        onClose={() => setOpen(null)}
      />
    </div>
  );
}

function BranchCard({ branch: b, onManage }: { branch: BranchListItem; onManage: () => void }) {
  const t = useTranslations('branches');
  const timezone = useMe().data?.tenant?.timezone ?? 'Africa/Kigali';
  const weekday = new Date(`${todayInTimezone(timezone)}T00:00:00Z`).getUTCDay();
  const today = b.hours.find((h) => h.dayOfWeek === weekday);
  const hoursText = !today?.configured
    ? t('noHours')
    : today.isClosed
      ? t('closedToday')
      : t('openToday', { from: today.opensAt ?? '', to: today.closesAt ?? '' });

  return (
    <Card className={cn(b.status !== 'ACTIVE' && 'opacity-70')}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {b.name}
          {b.status !== 'ACTIVE' ? <Badge variant="neutral">{t('inactive')}</Badge> : null}
        </CardTitle>
        <CardDescription>{[b.address, b.district].filter(Boolean).join(' · ') || '—'}</CardDescription>
        <CardAction>
          <Button size="sm" variant="outline" onClick={onManage}>
            {t('manage')}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-2 text-caption text-muted-foreground">
        <p className="flex items-center gap-2">
          <Clock className="size-4" /> {hoursText}
        </p>
        <p className="flex items-center gap-2">
          <Users className="size-4" /> {t('staff', { count: b.staffCount })}
        </p>
        {b.latitude !== null ? (
          <p className="flex items-center gap-2 tabular-nums">
            <MapPin className="size-4" /> {b.latitude.toFixed(4)}, {b.longitude?.toFixed(4)}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
