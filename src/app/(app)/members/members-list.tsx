'use client';

import {
  ChevronLeft,
  CalendarClock,
  ChevronRight,
  Clock,
  Download,
  FileUp,
  Layers,
  Plus,
  Search,
  UserRoundSearch,
  Users,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useRef, useState } from 'react';

import { MemberAvatar } from '@/components/member-avatar';
import { Money } from '@/components/money';
import { PageHeader } from '@/components/page-header';
import { MembershipStatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useCan, useMe } from '@/features/auth/queries';
import { useMembers } from '@/features/members/queries';
import { qs } from '@/lib/api/client';
import { usePlans } from '@/features/plans/queries';
import { formatDate, formatMoney, formatPhone } from '@/lib/format';
import { cn } from '@/lib/utils';
import { MEMBER_LIST_FILTERS, type MemberListItem } from '@/shared';
import { useHasFeature, useCanAct } from '@/features/saas/queries';

import { PrintListDialog } from './print-list-dialog';

const PAGE_SIZE = 25;

const listParams = {
  q: parseAsString.withDefault(''),
  filter: parseAsStringLiteral(MEMBER_LIST_FILTERS).withDefault('all'),
  plan: parseAsString.withDefault(''),
  page: parseAsInteger.withDefault(1),
};

export function MembersList() {
  const t = useTranslations('members');
  const tc = useTranslations('common');
  const canCreate = useCanAct('members', 'members.create');
  const canImport = useCan('members.import');
  const hasImports = useHasFeature('imports');
  const canExport = useCan('members.view', 'members.export');
  // the overlap clean-up page is for staff who can fix memberships
  const canAdjust = useCan('subscriptions.adjust');
  const [params, setParams] = useQueryStates(listParams, { history: 'replace', scroll: false });
  const { data, isPending, isFetching, isError, refetch } = useMembers({
    q: params.q || undefined,
    filter: params.filter,
    planId: params.plan || undefined,
    page: params.page,
    pageSize: PAGE_SIZE,
  });

  const filtered = !!params.q || params.filter !== 'all' || !!params.plan;
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={data ? t('subtitle', { count: total }) : ' '}
        actions={
          <>
            {canExport && total > 0 ? (
              <Button asChild variant="outline">
                {/* a plain download through the same-origin proxy; the session cookie authenticates it */}
                <a
                  href={`/api/members/export.csv${qs({ q: params.q, filter: params.filter, planId: params.plan })}`}
                  download
                >
                  <Download data-icon="inline-start" /> {t('export')}
                </a>
              </Button>
            ) : null}
            <PrintListDialog />
            {canAdjust ? (
              <Button asChild variant="ghost">
                <Link href="/members/overlaps">
                  <Layers data-icon="inline-start" /> {t('overlaps')}
                </Link>
              </Button>
            ) : null}
            <Button asChild variant="ghost">
              <Link href="/members/renewals">
                <CalendarClock data-icon="inline-start" /> {t('renewalsLink')}
              </Link>
            </Button>
            {canImport && hasImports ? (
              <Button asChild variant="ghost">
                <Link href="/members/import">
                  <FileUp data-icon="inline-start" /> {t('import')}
                </Link>
              </Button>
            ) : null}
            {canCreate ? (
              <Button asChild variant="pop">
                <Link href="/members/new">
                  <Plus data-icon="inline-start" /> {t('add')}
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      <div data-slot="card" className="overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/8">
        <Toolbar
          q={params.q}
          filter={params.filter}
          plan={params.plan}
          onChange={(next) => void setParams({ ...next, page: 1 })}
        />

        {isError ? (
          <Empty className="py-12">
            <EmptyHeader>
              <EmptyTitle>{t('noResultsTitle')}</EmptyTitle>
            </EmptyHeader>
            <EmptyContent>
              <Button variant="outline" onClick={() => void refetch()}>
                {tc('retry')}
              </Button>
            </EmptyContent>
          </Empty>
        ) : isPending ? (
          <ListSkeleton />
        ) : total === 0 ? (
          <Empty className="py-14">
            <EmptyHeader>
              <EmptyMedia variant="icon">{filtered ? <UserRoundSearch /> : <Users />}</EmptyMedia>
              <EmptyTitle>{filtered ? t('noResultsTitle') : t('emptyTitle')}</EmptyTitle>
              <EmptyDescription>{filtered ? t('noResultsBody') : t('emptyBody')}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              {filtered ? (
                <Button
                  variant="outline"
                  onClick={() => void setParams({ q: null, filter: null, plan: null, page: null })}
                >
                  {t('clearFilters')}
                </Button>
              ) : canCreate ? (
                <Button asChild variant="pop">
                  <Link href="/members/new">
                    <Plus data-icon="inline-start" /> {t('add')}
                  </Link>
                </Button>
              ) : null}
            </EmptyContent>
          </Empty>
        ) : (
          <div className={cn('transition-opacity', isFetching && 'opacity-60')}>
            <MembersTable members={data.items} />
            <MemberCards members={data.items} />
          </div>
        )}

        {total > 0 ? (
          <div className="flex items-center justify-between gap-4 border-t px-4 py-3">
            <p className="text-caption text-muted-foreground tabular-nums">
              {t('range', {
                from: (params.page - 1) * PAGE_SIZE + 1,
                to: Math.min(params.page * PAGE_SIZE, total),
                total,
              })}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon-sm"
                aria-label={t('previous')}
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
                aria-label={t('next')}
                disabled={params.page >= pages}
                onClick={() => void setParams({ page: params.page + 1 })}
              >
                <ChevronRight />
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Toolbar({
  q,
  filter,
  plan,
  onChange,
}: {
  q: string;
  filter: (typeof MEMBER_LIST_FILTERS)[number];
  plan: string;
  onChange: (next: {
    q?: string | null;
    filter?: (typeof MEMBER_LIST_FILTERS)[number] | null;
    plan?: string | null;
  }) => void;
}) {
  const t = useTranslations('members');
  const { data: plans } = usePlans();
  // typing stays instant; the URL and the request follow after a short pause
  const [text, setText] = useState(q);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const search = (value: string) => {
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onChange({ q: value.trim() || null }), 300);
  };

  return (
    <div className="space-y-3 border-b p-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <InputGroup className="sm:max-w-md">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            value={text}
            onChange={(e) => search(e.target.value)}
            placeholder={t('searchPlaceholder')}
            aria-label={t('searchLabel')}
          />
          {text ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" aria-label="Clear" onClick={() => search('')}>
                <X />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
        <Select value={plan || 'any'} onValueChange={(v) => onChange({ plan: v === 'any' ? null : v })}>
          <SelectTrigger className="w-full sm:w-56" aria-label={t('planFilter')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="any">{t('allPlans')}</SelectItem>
            {plans?.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Filter by status">
        {MEMBER_LIST_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => onChange({ filter: f === 'all' ? null : f })}
            className={cn(
              'h-8 shrink-0 rounded-full border px-3.5 text-caption font-semibold transition-colors pointer-coarse:h-9',
              filter === f
                ? 'border-transparent bg-primary text-primary-foreground'
                : 'bg-card text-muted-foreground hover:border-brand-300 hover:text-foreground',
            )}
          >
            {t(`filters.${f}`)}
          </button>
        ))}
      </div>
    </div>
  );
}

function useStatusDetail() {
  const t = useTranslations('members');
  return (m: MemberListItem) => {
    const { status, daysLeft } = m.membership;
    if (daysLeft === null) return undefined;
    if (status === 'EXPIRING_SOON' || status === 'ACTIVE') return t('daysLeft', { count: daysLeft });
    if (status === 'EXPIRED') return t('endedAgo', { count: Math.abs(daysLeft) });
    return undefined;
  };
}

function Balance({ amount, currency }: { amount: number; currency: string }) {
  const t = useTranslations('members');
  if (amount > 0) {
    return (
      <Badge variant="destructive">
        {t('owes')}
        <Money amount={amount} currency={currency} />
      </Badge>
    );
  }
  if (amount < 0) {
    return (
      <Badge variant="info">
        {t('credit')}
        <Money amount={-amount} currency={currency} />
      </Badge>
    );
  }
  return <span className="text-caption text-muted-foreground">{t('settled')}</span>;
}

function useCurrency() {
  return useMe().data?.tenant?.currency ?? 'RWF';
}

function MembersTable({ members }: { members: MemberListItem[] }) {
  const t = useTranslations('members');
  const detail = useStatusDetail();
  const currency = useCurrency();
  return (
    <Table className="hidden md:table">
      <TableHeader className="bg-muted/60">
        <TableRow className="hover:bg-transparent">
          <TableHead className="h-10 px-4 text-caption font-bold">{t('columns.member')}</TableHead>
          <TableHead className="text-caption font-bold">{t('columns.plan')}</TableHead>
          <TableHead className="text-caption font-bold">{t('columns.status')}</TableHead>
          <TableHead className="text-caption font-bold">{t('columns.validUntil')}</TableHead>
          <TableHead className="px-4 text-right text-caption font-bold">{t('columns.balance')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {members.map((m) => (
          <TableRow key={m.id} className="relative">
            <TableCell className="px-4 py-3">
              <div className="flex items-center gap-3">
                <MemberAvatar name={m.fullName} photoUrl={m.photoUrl} className="size-9" />
                <div className="min-w-0">
                  {/* the link covers the whole row */}
                  <Link
                    href={`/members/${m.id}`}
                    className="block truncate font-bold after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
                  >
                    {m.fullName}
                  </Link>
                  <p className="truncate text-caption text-muted-foreground tabular-nums">
                    {m.memberNumber} · {formatPhone(m.phone)}
                  </p>
                </div>
              </div>
            </TableCell>
            <TableCell className="max-w-48 truncate">
              {m.membership.currentPlan ?? <span className="text-muted-foreground">—</span>}
            </TableCell>
            <TableCell>
              {m.archivedAt ? (
                <Badge variant="neutral">{t('filters.archived')}</Badge>
              ) : (
                <div className="flex flex-col items-start gap-1">
                  <MembershipStatusBadge status={m.membership.status} detail={detail(m)} />
                  <PaymentWaitingBadge waiting={m.paymentWaiting} currency={currency} />
                </div>
              )}
            </TableCell>
            <TableCell className="tabular-nums">{formatDate(m.membership.validUntil)}</TableCell>
            <TableCell className="px-4 text-right">
              <Balance amount={m.balance} currency={currency} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function MemberCards({ members }: { members: MemberListItem[] }) {
  const detail = useStatusDetail();
  const currency = useCurrency();
  return (
    <ul className="divide-y md:hidden">
      {members.map((m) => (
        <li key={m.id}>
          <Link href={`/members/${m.id}`} className="flex items-start gap-3 p-4 active:bg-muted">
            <MemberAvatar name={m.fullName} photoUrl={m.photoUrl} />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div>
                <p className="truncate font-bold">{m.fullName}</p>
                <p className="truncate text-caption text-muted-foreground tabular-nums">
                  {formatPhone(m.phone)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <MembershipStatusBadge status={m.membership.status} detail={detail(m)} />
                {m.balance !== 0 ? <Balance amount={m.balance} currency={currency} /> : null}
                <PaymentWaitingBadge waiting={m.paymentWaiting} currency={currency} />
              </div>
              {m.membership.currentPlan ? (
                <p className="text-caption text-muted-foreground">{m.membership.currentPlan}</p>
              ) : null}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ListSkeleton() {
  return (
    <div className="divide-y">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3">
          <Skeleton className="size-9 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3 w-56" />
          </div>
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
      ))}
    </div>
  );
}

/** A member said "I paid" from their page and staff haven't checked it yet. Not money received. */
function PaymentWaitingBadge({
  waiting,
  currency,
}: {
  waiting: MemberListItem['paymentWaiting'];
  currency: string;
}) {
  const t = useTranslations('member.paymentWaiting');
  if (!waiting) return null;
  return (
    <Badge variant="warning">
      <Clock data-icon="inline-start" />
      {t('badge', { count: waiting.count })}
      {waiting.count === 1 ? ` · ${formatMoney(waiting.amount, currency)}` : null}
    </Badge>
  );
}
