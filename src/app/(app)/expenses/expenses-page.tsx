'use client';

import { Paperclip, Plus, Receipt, Search, Tags } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useState } from 'react';

import { Money } from '@/components/money';
import { PageHeader } from '@/components/page-header';
import { ExpenseStatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useCan, useMe } from '@/features/auth/queries';
import { useBranches } from '@/features/branches/queries';
import { useExpenseCategories, useExpenses } from '@/features/expenses/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { EXPENSE_STATUSES, type Expense, type ExpenseStatus, addDays, todayInTimezone } from '@/shared';

import { CategoriesDialog } from './categories-dialog';
import { ExpenseDetail } from './expense-detail';
import { ExpenseDialog } from './expense-dialog';

const PERIODS = ['month', 'lastMonth', 'custom'] as const;
type Period = (typeof PERIODS)[number];
const STATUSES = ['all', ...EXPENSE_STATUSES] as const;

function rangeFor(period: Period, today: string, from: string, to: string) {
  if (period === 'lastMonth') {
    const last = addDays(`${today.slice(0, 8)}01`, -1);
    return { from: `${last.slice(0, 8)}01`, to: last };
  }
  if (period === 'custom' && from && to) return { from, to };
  return { from: `${today.slice(0, 8)}01`, to: today };
}

/** Money going out: record (desk staff send for approval), approve, pay, void, receipts. */
export function ExpensesPage() {
  const t = useTranslations('expenses');
  const canManage = useCan('expenses.manage');
  const { data: me } = useMe();
  const today = todayInTimezone(me?.tenant?.timezone ?? 'Africa/Kigali');
  const currency = me?.tenant?.currency ?? 'RWF';
  const { data: branches = [] } = useBranches();
  const { data: categories = [] } = useExpenseCategories(true);
  const [params, setParams] = useQueryStates(
    {
      period: parseAsStringLiteral(PERIODS).withDefault('month'),
      from: parseAsString.withDefault(''),
      to: parseAsString.withDefault(''),
      status: parseAsStringLiteral(STATUSES).withDefault('all'),
      category: parseAsString.withDefault(''),
      branch: parseAsString.withDefault(''),
      q: parseAsString.withDefault(''),
      page: parseAsInteger.withDefault(1),
    },
    { history: 'replace' },
  );
  const [text, setText] = useState(params.q);
  const q = useDebouncedValue(text, 300);
  const range = rangeFor(params.period, today, params.from, params.to);
  const { data, isPending, isFetching } = useExpenses({
    ...range,
    status: params.status,
    categoryId: params.category || undefined,
    branchId: params.branch || undefined,
    q: q || undefined,
    page: params.page,
    pageSize: 50,
  });
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [viewing, setViewing] = useState<Expense | null>(null);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const totals = data?.totals;

  const tile = (status: ExpenseStatus, key: 'waiting' | 'approved' | 'paid' | 'voided') => (
    <button
      type="button"
      onClick={() => void setParams({ status: params.status === status ? null : status, page: null })}
      className={cn(
        'rounded-2xl p-4 text-left ring-1 ring-foreground/8 transition-colors',
        key === 'paid' ? 'bg-brand-900 text-white' : 'bg-card hover:bg-muted/50',
        params.status === status && 'ring-2 ring-ring',
      )}
    >
      <p className={cn('text-caption', key === 'paid' ? 'text-white/70' : 'text-muted-foreground')}>
        {t(`totals.${key}`, { count: totals?.[key].count ?? 0 })}
      </p>
      <p className="mt-1 truncate text-h3 tabular-nums">
        <Money amount={totals?.[key].amount ?? 0} currency={currency} />
      </p>
    </button>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={`${canManage ? t('subtitle') : t('subtitleMine')} ${formatDate(range.from)} – ${formatDate(range.to)}`}
        actions={
          <>
            {canManage ? (
              <CategoriesDialog
                trigger={
                  <Button variant="outline">
                    <Tags data-icon="inline-start" /> {t('categoriesButton')}
                  </Button>
                }
              />
            ) : null}
            <Button variant="pop" onClick={() => setCreating(true)}>
              <Plus data-icon="inline-start" /> {t('new')}
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <ToggleGroup
          type="single"
          variant="outline"
          value={params.period}
          onValueChange={(v) =>
            v && void setParams({ period: v === 'month' ? null : (v as Period), page: null })
          }
        >
          {PERIODS.map((p) => (
            <ToggleGroupItem key={p} value={p} className="px-3">
              {t(`periods.${p}`)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {params.period === 'custom' ? (
          <>
            <Input
              type="date"
              className="w-40"
              aria-label={t('from')}
              value={params.from || range.from}
              onChange={(e) => void setParams({ from: e.target.value || null, page: null })}
            />
            <span className="text-muted-foreground">–</span>
            <Input
              type="date"
              className="w-40"
              aria-label={t('to')}
              value={params.to || range.to}
              onChange={(e) => void setParams({ to: e.target.value || null, page: null })}
            />
          </>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tile('PAID', 'paid')}
        {tile('APPROVED', 'approved')}
        {tile('DRAFT', 'waiting')}
        {tile('VOID', 'voided')}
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
              void setParams({ q: e.target.value || null, page: null });
            }}
            placeholder={t('search')}
            aria-label={t('search')}
          />
        </InputGroup>
        <Select
          value={params.status}
          onValueChange={(v) =>
            void setParams({ status: v === 'all' ? null : (v as ExpenseStatus), page: null })
          }
        >
          <SelectTrigger className="w-full sm:w-52" aria-label={t('status')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {t(`statuses.${s}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={params.category || 'all'}
          onValueChange={(v) => void setParams({ category: v === 'all' ? null : v, page: null })}
        >
          <SelectTrigger className="w-full sm:w-48" aria-label={t('category')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('allCategories')}</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {branches.length > 1 ? (
          <Select
            value={params.branch || 'all'}
            onValueChange={(v) => void setParams({ branch: v === 'all' ? null : v, page: null })}
          >
            <SelectTrigger className="w-full sm:w-48" aria-label={t('branch')}>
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
              <Receipt />
            </EmptyMedia>
            <EmptyTitle>{t('emptyTitle')}</EmptyTitle>
            <EmptyDescription>{t('emptyBody')}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="pop" onClick={() => setCreating(true)}>
              <Plus data-icon="inline-start" /> {t('new')}
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <Card className={cn('py-0 transition-opacity', isFetching && 'opacity-60')}>
          <ul className="divide-y">
            {data.items.map((x) => (
              <li key={x.id}>
                <button
                  type="button"
                  onClick={() => setViewing(x)}
                  className={cn(
                    'flex w-full items-center gap-3 p-4 text-left hover:bg-muted/50',
                    x.status === 'VOID' && 'opacity-60',
                  )}
                >
                  <span className="w-16 shrink-0 text-caption text-muted-foreground tabular-nums">
                    {formatDate(x.expenseDate).replace(/ \d{4}$/, '')}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn('block truncate font-semibold', x.status === 'VOID' && 'line-through')}
                    >
                      {x.description}
                    </span>
                    <span className="block truncate text-caption text-muted-foreground">
                      {[x.category?.name, x.vendorName, canManage ? x.recordedBy : null]
                        .filter(Boolean)
                        .join(' · ') || '—'}
                    </span>
                  </span>
                  {x.receiptUrl ? (
                    <Paperclip
                      className="size-4 shrink-0 text-muted-foreground"
                      aria-label={t('hasReceipt')}
                    />
                  ) : null}
                  <ExpenseStatusBadge status={x.status} className="hidden md:inline-flex" />
                  <span className="shrink-0 text-right font-bold tabular-nums">
                    <Money amount={x.amount} currency={x.currency} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {pages > 1 ? (
            <div className="flex items-center justify-end gap-2 border-t p-3 text-caption">
              <span className="text-muted-foreground">{t('page', { page: params.page, pages })}</span>
              <Button
                variant="outline"
                size="sm"
                disabled={params.page <= 1}
                onClick={() => void setParams({ page: params.page - 1 })}
              >
                {t('previous')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={params.page >= pages}
                onClick={() => void setParams({ page: params.page + 1 })}
              >
                {t('next')}
              </Button>
            </div>
          ) : null}
        </Card>
      )}

      {creating ? <ExpenseDialog onClose={() => setCreating(false)} /> : null}
      {editing ? <ExpenseDialog expense={editing} onClose={() => setEditing(null)} /> : null}
      {viewing ? (
        <ExpenseDetail expense={viewing} onEdit={setEditing} onClose={() => setViewing(null)} />
      ) : null}
    </div>
  );
}
