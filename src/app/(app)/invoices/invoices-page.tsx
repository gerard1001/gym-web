'use client';

import { Building2, FileText, Plus } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { parseAsStringLiteral, useQueryState, useQueryStates } from 'nuqs';
import { useState } from 'react';

import { Money } from '@/components/money';
import { PageHeader } from '@/components/page-header';
import { InvoiceStateBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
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
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useCan, useMe } from '@/features/auth/queries';
import { useBillingAccounts } from '@/features/billing/queries';
import type { InvoiceListQuery } from '@/features/invoices/api';
import { useInvoices } from '@/features/invoices/queries';
import { formatDate, formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';

import { AccountDialog } from './account-dialog';
import { AccountSheet } from './account-sheet';
import { NewInvoiceDialog } from './new-invoice-dialog';

const FILTERS = ['open', 'overdue', 'DRAFT', 'PAID', 'VOID', 'all'] as const;
type Filter = (typeof FILTERS)[number];

function queryFor(f: Filter): InvoiceListQuery {
  if (f === 'open') return { open: 'true' };
  if (f === 'overdue') return { overdue: 'true' };
  if (f === 'all') return {};
  return { status: f };
}

export function InvoicesPage() {
  const t = useTranslations('invoices');
  const canManage = useCan('billing.manage');
  const [params, setParams] = useQueryStates(
    {
      tab: parseAsStringLiteral(['invoices', 'accounts'] as const).withDefault('invoices'),
      filter: parseAsStringLiteral(FILTERS).withDefault('open'),
    },
    { history: 'replace' },
  );
  const [newInvoiceFor, setNewInvoiceFor] = useState<string | null | undefined>(undefined);
  const [creatingAccount, setCreatingAccount] = useState(false);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          canManage ? (
            <Button variant="pop" onClick={() => setNewInvoiceFor(null)}>
              <Plus data-icon="inline-start" /> {t('new')}
            </Button>
          ) : null
        }
      />
      <ToggleGroup
        type="single"
        variant="outline"
        value={params.tab}
        onValueChange={(v) => v && void setParams({ tab: v as 'invoices' | 'accounts' })}
      >
        <ToggleGroupItem value="invoices" className="px-3">
          <FileText /> {t('tabs.invoices')}
        </ToggleGroupItem>
        <ToggleGroupItem value="accounts" className="px-3">
          <Building2 /> {t('tabs.accounts')}
        </ToggleGroupItem>
      </ToggleGroup>

      {params.tab === 'invoices' ? (
        <InvoicesTab
          filter={params.filter}
          onFilter={(f) => void setParams({ filter: f })}
          onNew={canManage ? () => setNewInvoiceFor(null) : undefined}
        />
      ) : (
        <AccountsTab onNewInvoice={canManage ? (id) => setNewInvoiceFor(id) : undefined} />
      )}

      {newInvoiceFor !== undefined ? (
        <NewInvoiceDialog
          accountId={newInvoiceFor}
          onClose={() => setNewInvoiceFor(undefined)}
          onCreateAccount={() => {
            setNewInvoiceFor(undefined);
            void setParams({ tab: 'accounts' });
            setCreatingAccount(true);
          }}
        />
      ) : null}
      {creatingAccount ? <AccountDialog onClose={() => setCreatingAccount(false)} /> : null}
    </div>
  );
}

function useCurrency() {
  return useMe().data?.tenant?.currency ?? 'RWF';
}

function InvoicesTab({
  filter,
  onFilter,
  onNew,
}: {
  filter: Filter;
  onFilter: (f: Filter) => void;
  onNew?: () => void;
}) {
  const t = useTranslations('invoices');
  const { data, isPending, isFetching } = useInvoices({ ...queryFor(filter), pageSize: 100 });
  const currency = useCurrency();

  return (
    <div className="space-y-4">
      {data ? (
        <div className="flex flex-wrap gap-2">
          <Badge variant="info" className="h-7">
            {t('open', {
              count: data.totals.open.count,
              amount: formatMoney(data.totals.open.amount, currency),
            })}
          </Badge>
          {data.totals.overdue.count ? (
            <Badge variant="destructive" className="h-7">
              {t('overdue', {
                count: data.totals.overdue.count,
                amount: formatMoney(data.totals.overdue.amount, currency),
              })}
            </Badge>
          ) : null}
        </div>
      ) : null}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => onFilter(f)}
            className={cn(
              'h-8 shrink-0 rounded-full border px-3.5 text-caption font-semibold',
              filter === f
                ? 'border-transparent bg-primary text-primary-foreground'
                : 'bg-card text-muted-foreground',
            )}
          >
            {t(`filters.${f}`)}
          </button>
        ))}
      </div>
      {isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : !data?.items.length ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileText />
            </EmptyMedia>
            <EmptyTitle>{t('emptyInvoices')}</EmptyTitle>
            <EmptyDescription>{t('emptyInvoicesBody')}</EmptyDescription>
          </EmptyHeader>
          {onNew ? (
            <EmptyContent>
              <Button variant="pop" onClick={onNew}>
                <Plus data-icon="inline-start" /> {t('new')}
              </Button>
            </EmptyContent>
          ) : null}
        </Empty>
      ) : (
        <Card className={cn('py-0 transition-opacity', isFetching && 'opacity-60')}>
          <ul className="divide-y">
            {data.items.map((inv) => (
              <li key={inv.id}>
                <Link
                  href={`/invoices/${inv.id}`}
                  className="flex flex-wrap items-center gap-3 p-4 hover:bg-muted/50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-bold">
                      <span className="truncate">{inv.billTo.name}</span>
                      <span className="text-caption font-normal text-muted-foreground tabular-nums">
                        {inv.invoiceNumber ?? t('draft')}
                      </span>
                    </p>
                    <p className="text-caption text-muted-foreground">
                      {t('lines', { count: inv.lineCount })}
                      {inv.dueDate ? ` · ${t('due', { date: formatDate(inv.dueDate) })}` : ''}
                      {inv.daysOverdue > 0 ? ` · ${t('daysOverdue', { count: inv.daysOverdue })}` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <Money amount={inv.total} currency={inv.currency} className="block font-bold" />
                    {inv.balance > 0 && inv.status !== 'DRAFT' ? (
                      <span className="text-caption text-muted-foreground">
                        {t('balance')}: <Money amount={inv.balance} currency={inv.currency} />
                      </span>
                    ) : null}
                  </div>
                  <InvoiceStateBadge state={inv.state} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function AccountsTab({ onNewInvoice }: { onNewInvoice?: (accountId: string) => void }) {
  const t = useTranslations('invoices.accounts');
  const canManage = useCan('billing.manage');
  const { data, isPending } = useBillingAccounts({ includeInactive: 'true' });
  const currency = useCurrency();
  const [creating, setCreating] = useState(false);
  // in the URL, so search (and links) can open a payer directly: ?tab=accounts&account=<id>
  const [openId, setOpenId] = useQueryState('account', { history: 'replace' });

  return (
    <div className="space-y-4">
      {canManage ? (
        <div className="flex justify-end">
          <Button variant="outline" onClick={() => setCreating(true)}>
            <Plus data-icon="inline-start" /> {t('new')}
          </Button>
        </div>
      ) : null}
      {isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : !data?.length ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Building2 />
            </EmptyMedia>
            <EmptyTitle>{t('empty')}</EmptyTitle>
            <EmptyDescription>{t('emptyBody')}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card className="py-0">
          <ul className="divide-y">
            {data.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => void setOpenId(a.id)}
                  className={cn(
                    'flex w-full flex-wrap items-center gap-3 p-4 text-left hover:bg-muted/50',
                    !a.isActive && 'opacity-60',
                  )}
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
                    <Building2 className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-bold">
                      <span className="truncate">{a.name}</span>
                      {!a.isActive ? <Badge variant="neutral">{t('inactive')}</Badge> : null}
                    </span>
                    <span className="block truncate text-caption text-muted-foreground">
                      {t(`types.${a.payerType}`)} · {t('activeMemberships', { count: a.totals.activeNow })}
                      {a.contactName ? ` · ${a.contactName}` : ''}
                    </span>
                  </span>
                  {a.totals.balance > 0 ? (
                    <Badge variant="destructive">
                      {t('owed', { amount: formatMoney(a.totals.balance, currency) })}
                    </Badge>
                  ) : a.totals.credit > 0 ? (
                    <Badge variant="info">
                      {t('credit', { amount: formatMoney(a.totals.credit, currency) })}
                    </Badge>
                  ) : (
                    <span className="text-caption text-muted-foreground">{t('settled')}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {creating ? <AccountDialog onClose={() => setCreating(false)} /> : null}
      <AccountSheet accountId={openId} onClose={() => void setOpenId(null)} onNewInvoice={onNewInvoice} />
    </div>
  );
}
