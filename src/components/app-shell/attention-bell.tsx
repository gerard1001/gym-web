'use client';

import { Banknote, Bell, CircleCheck, FileText, ListTodo, RotateCcw, Wrench } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useAttention } from '@/features/attention/queries';
import { useMe } from '@/features/auth/queries';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Attention } from '@/shared';

type Item = {
  key: string;
  icon: typeof Bell;
  tone: string;
  title: string;
  body?: string;
  action: string;
  href: Route;
  count: number;
};

/** Things waiting for this person, as rows that each lead to where they're dealt with. */
function useItems(a: Attention | undefined): Item[] {
  const t = useTranslations('shell.bell');
  const currency = useMe().data?.tenant?.currency ?? 'RWF';
  if (!a) return [];
  const m = (v: number) => formatMoney(v, currency);
  const items: Item[] = [];
  if (a.paymentsToConfirm?.count)
    items.push({
      key: 'claims',
      icon: Banknote,
      tone: 'bg-warning-soft text-warning-soft-foreground',
      title: t('claims', { count: a.paymentsToConfirm.count }),
      body: t('claimsBody', { amount: m(a.paymentsToConfirm.amount) }),
      action: t('review'),
      href: '/payments/confirm',
      count: a.paymentsToConfirm.count,
    });
  if (a.refundRequests?.count)
    items.push({
      key: 'refunds',
      icon: RotateCcw,
      tone: 'bg-warning-soft text-warning-soft-foreground',
      title: t('refunds', { count: a.refundRequests.count }),
      body: m(a.refundRequests.amount),
      action: t('decide'),
      href: '/payments/refunds',
      count: a.refundRequests.count,
    });
  const tasks = a.tasks.overdue + a.tasks.dueToday;
  if (tasks)
    items.push({
      key: 'tasks',
      icon: ListTodo,
      tone: a.tasks.overdue
        ? 'bg-destructive-soft text-destructive-soft-foreground'
        : 'bg-info-soft text-info-soft-foreground',
      title:
        a.tasks.overdue && a.tasks.dueToday
          ? t('tasksBoth', { overdue: a.tasks.overdue, today: a.tasks.dueToday })
          : a.tasks.overdue
            ? t('tasksOverdue', { count: a.tasks.overdue })
            : t('tasksToday', { count: a.tasks.dueToday }),
      action: t('open'),
      href: (a.tasks.overdue ? '/tasks?due=overdue' : '/tasks?due=today') as Route,
      count: tasks,
    });
  if (a.overdueInvoices?.count)
    items.push({
      key: 'invoices',
      icon: FileText,
      tone: 'bg-info-soft text-info-soft-foreground',
      title: t('invoices', { count: a.overdueInvoices.count }),
      body: t('invoicesBody', { amount: m(a.overdueInvoices.amount) }),
      action: t('open'),
      href: '/invoices?filter=overdue' as Route,
      count: a.overdueInvoices.count,
    });
  if (a.equipmentOutOfOrder)
    items.push({
      key: 'equipment',
      icon: Wrench,
      tone: 'bg-neutral-soft text-neutral-soft-foreground',
      title: t('equipment', { count: a.equipmentOutOfOrder }),
      action: t('open'),
      href: '/equipment?status=OUT_OF_ORDER' as Route,
      count: a.equipmentOutOfOrder,
    });
  return items;
}

/**
 * The bell in the top bar: how many things wait for this person (payments to confirm, refunds
 * to approve, tasks due, overdue invoices, broken equipment), opening onto the list. Only things
 * they can act on; the counts come from GET /attention, kept fresh by live updates.
 */
export function AttentionBell({ className }: { className?: string }) {
  const t = useTranslations('shell.bell');
  const items = useItems(useAttention().data);
  const [open, setOpen] = useState(false);
  const total = items.reduce((n, i) => n + i.count, 0);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={total ? t('labelCount', { count: total }) : t('label')}
          className={cn(
            'relative',
            total && 'bg-accent text-accent-foreground hover:bg-accent/80',
            className,
          )}
        >
          <Bell className="size-5" />
          {total ? (
            <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-pop px-1 text-[0.6875rem] font-extrabold text-pop-foreground tabular-nums ring-2 ring-background">
              {total > 99 ? '99+' : total}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[min(24rem,calc(100vw-1rem))] gap-0 overflow-hidden rounded-2xl p-0"
      >
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="text-title font-extrabold">{t('title')}</p>
          {total ? (
            <p className="text-caption text-muted-foreground">{t('things', { count: total })}</p>
          ) : null}
        </div>
        {items.length ? (
          <ul className="divide-y">
            {items.map(({ key, icon: Icon, tone, title, body, action, href }) => (
              <li key={key}>
                <Link
                  href={href}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none"
                >
                  <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl', tone)}>
                    <Icon className="size-4.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{title}</span>
                    {body ? (
                      <span className="block truncate text-caption text-muted-foreground">{body}</span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-caption font-bold text-link">{action}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="flex items-center gap-2.5 px-4 py-6 text-body text-muted-foreground">
            <CircleCheck className="size-5 text-success" /> {t('empty')}
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}
