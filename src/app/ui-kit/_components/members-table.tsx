'use client';

import {
  createColumnHelper,
  functionalUpdate,
  rowPaginationFeature,
  rowSortingFeature,
  type SortingState,
  tableFeatures,
  type PaginationState,
  type Updater,
  useTable,
} from '@tanstack/react-table';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Search,
  UserRoundSearch,
  X,
} from 'lucide-react';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useRef, useState } from 'react';

import { Money } from '@/components/money';
import { MembershipStatusBadge, PaymentStatusBadge } from '@/components/status-badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
import { formatDate, formatPhone, initials } from '@/lib/format';
import { cn } from '@/lib/utils';
import { MEMBERSHIP_STATUSES, MEMBERSHIP_STATUS_LABELS, type MembershipStatus } from '@/shared';

import type { DemoMember } from '../_lib/demo-data';
import { useDemoMembers } from '../_lib/queries';

const PAGE_SIZE = 8;

/*
 * The pattern every list screen will follow:
 *   URL (nuqs)  →  feature hook (useXxx(params), in a queries module)  →  table in manual mode.
 * No fetching in this file: data comes from the hook.
 * Filters, sort and page live in the URL, so they survive refresh, can be shared,
 * and the back button works. The server does the filtering/sorting/paging.
 */
const searchParams = {
  q: parseAsString.withDefault(''),
  status: parseAsStringLiteral(['ALL', ...MEMBERSHIP_STATUSES] as const).withDefault('ALL'),
  sort: parseAsString.withDefault('name.asc'),
  page: parseAsInteger.withDefault(1),
};

// Stable, module-level table config (TanStack Table v9 requirement).
const features = tableFeatures({ rowSortingFeature, rowPaginationFeature });
const col = createColumnHelper<typeof features, DemoMember>();
const columns = col.columns([
  col.accessor('name', {
    header: 'Member',
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <Avatar className="size-9">
          <AvatarFallback className="bg-accent text-xs font-bold text-accent-foreground">
            {initials(row.original.name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate font-bold">{row.original.name}</p>
          <p className="truncate text-caption text-muted-foreground tabular-nums">
            {row.original.id} · {formatPhone(row.original.phone)}
          </p>
        </div>
      </div>
    ),
  }),
  col.accessor('plan', { header: 'Plan', enableSorting: false }),
  col.accessor('status', {
    header: 'Status',
    enableSorting: false,
    cell: ({ row }) => <StatusCell member={row.original} />,
  }),
  col.accessor('endsOn', {
    header: 'Ends',
    cell: ({ getValue }) => <span className="tabular-nums">{formatDate(getValue())}</span>,
  }),
  col.accessor('balance', {
    header: 'Balance',
    cell: ({ row }) =>
      row.original.balance > 0 ? (
        <PaymentStatusBadge status={row.original.payment} detail={<Money amount={row.original.balance} />} />
      ) : (
        <Money amount={0} className="text-muted-foreground" />
      ),
  }),
  col.display({
    id: 'actions',
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => <RowActions member={row.original} />,
  }),
]);

function StatusCell({ member }: { member: DemoMember }) {
  const detail =
    member.status === 'EXPIRING_SOON' && member.daysLeft !== null
      ? `${member.daysLeft} days`
      : member.status === 'EXPIRED' && member.daysLeft !== null
        ? `${-member.daysLeft}d ago`
        : undefined;
  return <MembershipStatusBadge status={member.status} detail={detail} />;
}

function RowActions({ member }: { member: DemoMember }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${member.name}`}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem>View profile</DropdownMenuItem>
        <DropdownMenuItem>Renew membership</DropdownMenuItem>
        <DropdownMenuItem>Record payment</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive">Archive</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function MembersTable() {
  const [params, setParams] = useQueryStates(searchParams, { history: 'replace', scroll: false });
  const { data, isFetching, isPending } = useDemoMembers({ ...params, pageSize: PAGE_SIZE });

  const [sortId, sortDir] = params.sort.split('.');
  const sorting: SortingState = [{ id: sortId!, desc: sortDir === 'desc' }];
  const pagination: PaginationState = { pageIndex: params.page - 1, pageSize: PAGE_SIZE };

  const table = useTable({
    features,
    columns,
    data: data?.rows ?? EMPTY,
    rowCount: data?.total ?? 0,
    manualSorting: true,
    manualPagination: true,
    enableSortingRemoval: false,
    state: { sorting, pagination },
    onSortingChange: (updater: Updater<SortingState>) => {
      const next = functionalUpdate(updater, sorting)[0];
      void setParams({ sort: next ? `${next.id}.${next.desc ? 'desc' : 'asc'}` : null, page: 1 });
    },
    onPaginationChange: (updater: Updater<PaginationState>) => {
      void setParams({ page: functionalUpdate(updater, pagination).pageIndex + 1 });
    },
  });

  const total = data?.total ?? 0;
  const from = total === 0 ? 0 : (params.page - 1) * PAGE_SIZE + 1;
  const to = Math.min(params.page * PAGE_SIZE, total);

  return (
    <div className="overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/8">
      <Toolbar
        q={params.q}
        status={params.status}
        onSearch={(q) => void setParams({ q: q || null, page: 1 })}
        onStatus={(status) => void setParams({ status, page: 1 })}
      />

      {/* desktop: table */}
      <div className={cn('hidden md:block', isFetching && !isPending && 'opacity-60 transition-opacity')}>
        <Table>
          <TableHeader className="bg-muted/60">
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="hover:bg-transparent">
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <TableHead
                      key={header.id}
                      className="h-10 px-4 text-caption font-bold text-muted-foreground"
                    >
                      {header.column.getCanSort() ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="-ml-2 inline-flex items-center gap-1 rounded-md px-2 py-1 hover:bg-muted hover:text-foreground"
                        >
                          <table.FlexRender header={header} />
                          {sorted === 'asc' ? (
                            <ArrowUp className="size-3.5" />
                          ) : sorted === 'desc' ? (
                            <ArrowDown className="size-3.5" />
                          ) : (
                            <ArrowUpDown className="size-3.5 opacity-40" />
                          )}
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isPending
              ? Array.from({ length: 5 }, (_, i) => (
                  <TableRow key={i}>
                    <TableCell className="px-4 py-3" colSpan={columns.length}>
                      <div className="flex items-center gap-3">
                        <Skeleton className="size-9 rounded-full" />
                        <div className="space-y-1.5">
                          <Skeleton className="h-3.5 w-40" />
                          <Skeleton className="h-3 w-56" />
                        </div>
                        <Skeleton className="ml-auto h-6 w-24 rounded-full" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              : table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id}>
                    {row.getAllCells().map((cell) => (
                      <TableCell key={cell.id} className="px-4 py-3">
                        <table.FlexRender cell={cell} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
          </TableBody>
        </Table>
      </div>

      {/* phones: cards */}
      <ul className={cn('divide-y md:hidden', isFetching && !isPending && 'opacity-60')}>
        {isPending
          ? Array.from({ length: 4 }, (_, i) => (
              <li key={i} className="flex items-center gap-3 p-4">
                <Skeleton className="size-10 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-3 w-44" />
                </div>
              </li>
            ))
          : data?.rows.map((m) => (
              <li key={m.id} className="flex items-start gap-3 p-4">
                <Avatar className="size-10">
                  <AvatarFallback className="bg-accent text-xs font-bold text-accent-foreground">
                    {initials(m.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-bold">{m.name}</p>
                      <p className="truncate text-caption text-muted-foreground tabular-nums">
                        {formatPhone(m.phone)}
                      </p>
                    </div>
                    <RowActions member={m} />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusCell member={m} />
                    {m.balance > 0 ? (
                      <PaymentStatusBadge status={m.payment} detail={<Money amount={m.balance} />} />
                    ) : null}
                  </div>
                  <p className="text-caption text-muted-foreground">
                    {m.plan} · ends {formatDate(m.endsOn)}
                  </p>
                </div>
              </li>
            ))}
      </ul>

      {!isPending && total === 0 ? (
        <Empty className="border-t py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <UserRoundSearch />
            </EmptyMedia>
            <EmptyTitle>No members found</EmptyTitle>
            <EmptyDescription>Try another name or phone number, or clear the filters.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={() => void setParams({ q: null, status: null, page: 1 })}>
              Clear filters
            </Button>
          </EmptyContent>
        </Empty>
      ) : null}

      <div className="flex items-center justify-between gap-4 border-t px-4 py-3">
        <p className="text-caption text-muted-foreground tabular-nums">
          {from}–{to} of {total} members
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label="Previous page"
          >
            <ChevronLeft />
          </Button>
          <span className="text-caption font-semibold tabular-nums">
            {params.page} / {Math.max(table.getPageCount(), 1)}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            aria-label="Next page"
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  );
}

const EMPTY: DemoMember[] = [];
type StatusFilter = 'ALL' | MembershipStatus;

function Toolbar({
  q,
  status,
  onSearch,
  onStatus,
}: {
  q: string;
  status: StatusFilter;
  onSearch: (q: string) => void;
  onStatus: (s: StatusFilter) => void;
}) {
  // Local input state so typing is instant; the URL/query only updates after a pause.
  const [value, setValue] = useState(q);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const update = (next: string) => {
    setValue(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onSearch(next), 300);
  };

  return (
    <div className="flex flex-col gap-3 border-b p-4 sm:flex-row">
      <InputGroup className="sm:max-w-sm">
        <InputGroupAddon>
          <Search />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          placeholder="Search name, phone or ID"
          value={value}
          onChange={(e) => update(e.target.value)}
          aria-label="Search members"
        />
        {value ? (
          <InputGroupAddon align="inline-end">
            <InputGroupButton size="icon-xs" aria-label="Clear search" onClick={() => update('')}>
              <X />
            </InputGroupButton>
          </InputGroupAddon>
        ) : null}
      </InputGroup>
      <Select value={status} onValueChange={(v) => onStatus(v as StatusFilter)}>
        <SelectTrigger className="w-full sm:w-48" aria-label="Filter by status">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All statuses</SelectItem>
          {MEMBERSHIP_STATUSES.map((s) => (
            <SelectItem key={s} value={s}>
              {MEMBERSHIP_STATUS_LABELS[s]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
