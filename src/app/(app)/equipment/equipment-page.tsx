'use client';

import { CalendarClock, Dumbbell, Plus, Search, Wrench } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { parseAsBoolean, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useState } from 'react';

import { PageHeader } from '@/components/page-header';
import { EquipmentStatusBadge, ServiceStateBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCan } from '@/features/auth/queries';
import { useBranches } from '@/features/branches/queries';
import { useEquipmentList, useMaintenanceList } from '@/features/equipment/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { cn } from '@/lib/utils';
import { EQUIPMENT_STATUSES, MAINTENANCE_STATUSES, MAINTENANCE_TYPES } from '@/shared';

import { EquipmentDialog } from './equipment-dialog';
import { MaintenanceRows } from './maintenance-list';

const VIEWS = ['register', 'maintenance'] as const;
const STATUS_FILTERS = ['in_use', ...EQUIPMENT_STATUSES, 'all'] as const;
const WORK_FILTERS = [...MAINTENANCE_STATUSES, 'all'] as const;

/** The equipment register and the maintenance to-do list. */
export function EquipmentPage() {
  const t = useTranslations('equipment');
  const canManage = useCan('equipment.manage');
  const [{ view }, setParams] = useQueryStates(
    { view: parseAsStringLiteral(VIEWS).withDefault('register') },
    { history: 'replace' },
  );
  const [creating, setCreating] = useState(false);
  const { data: summary } = useEquipmentList({});
  const categories = summary?.categories ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          canManage ? (
            <Button variant="pop" onClick={() => setCreating(true)}>
              <Plus data-icon="inline-start" /> {t('new')}
            </Button>
          ) : null
        }
      />
      <Tabs
        value={view}
        onValueChange={(v) => void setParams({ view: v === 'register' ? null : (v as 'maintenance') })}
      >
        <TabsList>
          <TabsTrigger value="register">{t('tabs.register')}</TabsTrigger>
          <TabsTrigger value="maintenance">
            {t('tabs.maintenance')}
            {summary?.counts.openRepairs ? (
              <span className="text-destructive-soft-foreground tabular-nums">
                {summary.counts.openRepairs}
              </span>
            ) : null}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="register" className="mt-4">
          <Register categories={categories} onCreate={canManage ? () => setCreating(true) : undefined} />
        </TabsContent>
        <TabsContent value="maintenance" className="mt-4">
          <Maintenance />
        </TabsContent>
      </Tabs>
      {creating ? <EquipmentDialog categories={categories} onClose={() => setCreating(false)} /> : null}
    </div>
  );
}

function Register({ categories, onCreate }: { categories: string[]; onCreate?: () => void }) {
  const t = useTranslations('equipment');
  const { data: branches = [] } = useBranches();
  const [params, setParams] = useQueryStates(
    {
      status: parseAsStringLiteral(STATUS_FILTERS).withDefault('in_use'),
      category: parseAsString.withDefault(''),
      branch: parseAsString.withDefault(''),
      q: parseAsString.withDefault(''),
      due: parseAsBoolean.withDefault(false),
    },
    { history: 'replace' },
  );
  const [text, setText] = useState(params.q);
  const q = useDebouncedValue(text, 300);
  const { data, isPending, isFetching } = useEquipmentList({
    status: params.status,
    category: params.category || undefined,
    branchId: params.branch || undefined,
    q: q || undefined,
    serviceDue: params.due ? 'true' : undefined,
  });
  const c = data?.counts;

  const tile = (
    label: string,
    value: number | undefined,
    active: boolean,
    onClick: () => void,
    tone?: 'destructive' | 'warning',
  ) => (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-2xl bg-card p-4 text-left ring-1 ring-foreground/8 hover:bg-muted/50',
        active && 'ring-2 ring-ring',
      )}
    >
      <p className="text-caption text-muted-foreground">{label}</p>
      <p
        className={cn(
          'mt-1 text-h3 tabular-nums',
          value && tone === 'destructive' && 'text-destructive-soft-foreground',
          value && tone === 'warning' && 'text-warning-soft-foreground',
        )}
      >
        {value ?? '—'}
      </p>
    </button>
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tile(
          t('counts.active'),
          c?.active,
          params.status === 'ACTIVE' && !params.due,
          () => void setParams({ status: params.status === 'ACTIVE' ? null : 'ACTIVE', due: null }),
        )}
        {tile(
          t('counts.outOfOrder'),
          c?.outOfOrder,
          params.status === 'OUT_OF_ORDER',
          () =>
            void setParams({ status: params.status === 'OUT_OF_ORDER' ? null : 'OUT_OF_ORDER', due: null }),
          'destructive',
        )}
        {tile(
          t('counts.serviceDue'),
          c?.serviceDue,
          params.due,
          () => void setParams({ due: params.due ? null : true, status: null }),
          'warning',
        )}
        {tile(
          t('counts.openRepairs'),
          c?.openRepairs,
          false,
          () => void setParams({ status: null, due: null }),
          'destructive',
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <InputGroup className="sm:max-w-xs">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              void setParams({ q: e.target.value || null });
            }}
            placeholder={t('search')}
            aria-label={t('search')}
          />
        </InputGroup>
        <Select
          value={params.status}
          onValueChange={(v) =>
            void setParams({ status: v === 'in_use' ? null : (v as (typeof STATUS_FILTERS)[number]) })
          }
        >
          <SelectTrigger className="w-full sm:w-44" aria-label={t('status')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_FILTERS.map((s) => (
              <SelectItem key={s} value={s}>
                {t(`statuses.${s}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {categories.length ? (
          <Select
            value={params.category || 'all'}
            onValueChange={(v) => void setParams({ category: v === 'all' ? null : v })}
          >
            <SelectTrigger className="w-full sm:w-44" aria-label={t('category')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('allCategories')}</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
        {branches.length > 1 ? (
          <Select
            value={params.branch || 'all'}
            onValueChange={(v) => void setParams({ branch: v === 'all' ? null : v })}
          >
            <SelectTrigger className="w-full sm:w-44" aria-label={t('branch')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('allBranches')}</SelectItem>
              {branches.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
      </div>

      {isPending || !data ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : !data.items.length ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Dumbbell />
            </EmptyMedia>
            <EmptyTitle>{t('emptyTitle')}</EmptyTitle>
            <EmptyDescription>{t('emptyBody')}</EmptyDescription>
          </EmptyHeader>
          {onCreate ? (
            <EmptyContent>
              <Button variant="pop" onClick={onCreate}>
                <Plus data-icon="inline-start" /> {t('new')}
              </Button>
            </EmptyContent>
          ) : null}
        </Empty>
      ) : (
        <Card className={cn('py-0 transition-opacity', isFetching && 'opacity-60')}>
          <ul className="divide-y">
            {data.items.map((e) => (
              <li key={e.id}>
                <Link
                  href={`/equipment/${e.id}`}
                  className={cn(
                    'flex items-center gap-3 p-4 hover:bg-muted/50',
                    e.status === 'RETIRED' && 'opacity-60',
                  )}
                >
                  {e.photoUrl ? (
                    <Image
                      src={e.photoUrl}
                      alt=""
                      width={44}
                      height={44}
                      className="size-11 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
                      <Dumbbell className="size-5" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{e.name}</span>
                    <span className="block truncate text-caption text-muted-foreground">
                      {[e.category, [e.brand, e.model].filter(Boolean).join(' '), e.branch?.name]
                        .filter(Boolean)
                        .join(' · ') || '—'}
                    </span>
                  </span>
                  {e.openIssues ? (
                    <span className="hidden items-center gap-1 text-caption font-semibold text-destructive-soft-foreground sm:flex">
                      <Wrench className="size-3.5" /> {e.openIssues}
                    </span>
                  ) : null}
                  {e.serviceState && e.serviceState !== 'OK' ? (
                    <ServiceStateBadge state={e.serviceState} className="hidden md:inline-flex" />
                  ) : null}
                  <EquipmentStatusBadge status={e.status} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function Maintenance() {
  const t = useTranslations('equipment.maintenance');
  const tt = useTranslations('equipment.types');
  const [params, setParams] = useQueryStates(
    {
      work: parseAsStringLiteral(WORK_FILTERS).withDefault('OPEN'),
      type: parseAsStringLiteral(MAINTENANCE_TYPES),
    },
    { history: 'replace' },
  );
  const { data, isPending, isFetching } = useMaintenanceList({
    status: params.work,
    type: params.type ?? undefined,
    pageSize: 100,
  });
  return (
    <Card>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={params.work}
            onValueChange={(v) =>
              void setParams({ work: v === 'OPEN' ? null : (v as (typeof WORK_FILTERS)[number]) })
            }
          >
            <SelectTrigger className="w-40" aria-label={t('status')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {WORK_FILTERS.map((s) => (
                <SelectItem key={s} value={s}>
                  {t(`statuses.${s}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={params.type ?? 'all'}
            onValueChange={(v) =>
              void setParams({ type: v === 'all' ? null : (v as (typeof MAINTENANCE_TYPES)[number]) })
            }
          >
            <SelectTrigger className="w-40" aria-label={t('type')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('allTypes')}</SelectItem>
              {MAINTENANCE_TYPES.map((m) => (
                <SelectItem key={m} value={m}>
                  {tt(m)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {data ? (
            <span className="ml-auto flex items-center gap-1.5 text-caption text-muted-foreground">
              <CalendarClock className="size-4" /> {t('count', { count: data.total })}
            </span>
          ) : null}
        </div>
        {isPending || !data ? (
          <Skeleton className="h-48" />
        ) : (
          <div className={cn('transition-opacity', isFetching && 'opacity-60')}>
            <MaintenanceRows items={data.items} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
