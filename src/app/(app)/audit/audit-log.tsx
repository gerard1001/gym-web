'use client';

import { ChevronDown, ChevronLeft, ChevronRight, ClipboardList, LifeBuoy } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { useState } from 'react';

import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/features/auth/queries';
import { useAuditLog } from '@/features/audit/queries';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { AuditEntry } from '@/shared';

const AREAS = [
  'Member',
  'Payment',
  'Refund',
  'Invoice',
  'MembershipPlan',
  'StaffMembership',
  'Invitation',
  'Tenant',
  'Branch',
  'Discount',
  'Promotion',
  'MemberGroup',
  'BillingAccount',
  'BranchClosure',
  'MemberNote',
  'StaffProfile',
  'User',
] as const;
const PAGE_SIZE = 50;

export function AuditLog() {
  const t = useTranslations('audit');
  const timezone = useMe().data?.tenant?.timezone ?? 'Africa/Kigali';
  const [params, setParams] = useQueryStates(
    { area: parseAsString.withDefault(''), page: parseAsInteger.withDefault(1) },
    { history: 'replace' },
  );
  const { data, isPending, isFetching } = useAuditLog({
    entityType: params.area || undefined,
    page: params.page,
    pageSize: PAGE_SIZE,
  });
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          <Select
            value={params.area || 'all'}
            onValueChange={(v) => void setParams({ area: v === 'all' ? null : v, page: null })}
          >
            <SelectTrigger className="w-52" aria-label={t('area')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('allAreas')}</SelectItem>
              {AREAS.map((a) => (
                <SelectItem key={a} value={a}>
                  {t(`areas.${a}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      {isPending ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : !data?.items.length ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ClipboardList />
            </EmptyMedia>
            <EmptyTitle>{t('empty')}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card className={cn('py-0 transition-opacity', isFetching && 'opacity-60')}>
          <ul className="divide-y">
            {data.items.map((e) => (
              <Entry key={e.id} entry={e} timezone={timezone} />
            ))}
          </ul>
          <div className="flex items-center justify-end gap-2 border-t px-4 py-3">
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Previous page"
              disabled={params.page <= 1}
              onClick={() => void setParams({ page: params.page - 1 })}
            >
              <ChevronLeft />
            </Button>
            <span className="text-caption font-semibold tabular-nums">
              {t('page', { page: params.page, pages })}
            </span>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Next page"
              disabled={params.page >= pages}
              onClick={() => void setParams({ page: params.page + 1 })}
            >
              <ChevronRight />
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}

function Entry({ entry: e, timezone }: { entry: AuditEntry; timezone: string }) {
  const t = useTranslations('audit');
  const [open, setOpen] = useState(false);
  const changes = diff(e.before, e.after);
  const area = (AREAS as readonly string[]).includes(e.entityType)
    ? t(`areas.${e.entityType as (typeof AREAS)[number]}`)
    : e.entityType;

  return (
    <li className="space-y-2 p-4">
      <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{e.summary}</p>
          <p className="text-caption text-muted-foreground">
            {e.actorName ?? t('system')} · {formatDateTime(e.createdAt, timezone)}
            {e.reason ? ` · ${t('reason', { reason: e.reason })}` : null}
          </p>
        </div>
        {e.viaSupport ? (
          <Badge variant="info">
            <LifeBuoy /> {t('viaSupport')}
          </Badge>
        ) : null}
        <Badge variant="secondary">{area}</Badge>
      </div>
      <div className="flex flex-wrap gap-2">
        {e.entityType === 'Member' && e.entityId ? (
          <Button asChild size="xs" variant="outline">
            <Link href={`/members/${e.entityId}`}>{t('openMember')}</Link>
          </Button>
        ) : null}
        {changes.length ? (
          <Button size="xs" variant="ghost" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
            <ChevronDown className={cn('transition-transform', open && 'rotate-180')} /> {t('details')}
          </Button>
        ) : null}
      </div>
      {open ? (
        <div className="overflow-x-auto rounded-xl bg-muted p-3">
          <table className="w-full text-caption">
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="pr-4 font-semibold" />
                <th className="pr-4 font-semibold">{t('before')}</th>
                <th className="font-semibold">{t('after')}</th>
              </tr>
            </thead>
            <tbody>
              {changes.map(([key, before, after]) => (
                <tr key={key} className="align-top">
                  <td className="py-1 pr-4 font-semibold">{key}</td>
                  <td className="py-1 pr-4 break-all text-muted-foreground">{before}</td>
                  <td className="py-1 break-all">{after}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </li>
  );
}

/** The fields that differ between the before/after snapshots, as display strings. */
function diff(before: unknown, after: unknown): [string, string, string][] {
  const b = (before && typeof before === 'object' ? before : {}) as Record<string, unknown>;
  const a = (after && typeof after === 'object' ? after : {}) as Record<string, unknown>;
  const show = (v: unknown) =>
    v === undefined || v === null ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v);
  return [...new Set([...Object.keys(b), ...Object.keys(a)])]
    .filter((k) => JSON.stringify(b[k]) !== JSON.stringify(a[k]))
    .map((k) => [k, show(b[k]), show(a[k])]);
}
