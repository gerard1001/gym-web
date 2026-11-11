'use client';

import { CircleCheck, MoreHorizontal, Wrench, X } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Money } from '@/components/money';
import { MaintenanceStatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { useCan, useMe } from '@/features/auth/queries';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { MaintenanceItem } from '@/shared';

import { CancelMaintenanceDialog, CompleteDialog } from './maintenance-dialogs';

/** Fault reports, planned and finished work. Managers can complete or cancel open items. */
export function MaintenanceRows({
  items,
  showEquipment = true,
}: {
  items: MaintenanceItem[];
  showEquipment?: boolean;
}) {
  const t = useTranslations('equipment.maintenance');
  const tt = useTranslations('equipment.types');
  const canManage = useCan('equipment.manage');
  const { data: me } = useMe();
  const currency = me?.tenant?.currency ?? 'RWF';
  const [completing, setCompleting] = useState<MaintenanceItem | null>(null);
  const [cancelling, setCancelling] = useState<MaintenanceItem | null>(null);

  if (!items.length) {
    return (
      <Empty className="py-10">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Wrench />
          </EmptyMedia>
          <EmptyTitle>{t('emptyTitle')}</EmptyTitle>
          <EmptyDescription>{t('emptyBody')}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <>
      <ul className="divide-y">
        {items.map((m) => {
          const open = m.status === 'OPEN';
          const when = open
            ? m.scheduledFor
              ? t('planned', { date: formatDate(m.scheduledFor) })
              : t('reported', { date: formatDate(m.createdAt) })
            : m.status === 'DONE'
              ? t('doneOn', { date: formatDate(m.completedOn) })
              : t('cancelled');
          return (
            <li
              key={m.id}
              className={cn('flex items-start gap-3 py-3', m.status === 'CANCELLED' && 'opacity-60')}
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  {showEquipment ? (
                    <Link href={`/equipment/${m.equipment.id}`} className="hover:underline">
                      {m.equipment.name}
                    </Link>
                  ) : null}
                  <Badge variant={m.type === 'REPAIR' ? 'destructive' : 'secondary'}>{tt(m.type)}</Badge>
                  {m.overdue ? <Badge variant="warning">{t('overdue')}</Badge> : null}
                </p>
                <p className="text-body">{m.description}</p>
                <p className="text-caption text-muted-foreground">
                  {[
                    when,
                    m.reportedBy ? t('by', { name: m.reportedBy }) : null,
                    m.resolution,
                    m.vendorName,
                    m.cancelReason,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  {m.cost ? (
                    <>
                      {' · '}
                      <Money amount={m.cost} currency={currency} />
                    </>
                  ) : null}
                  {m.expenseId ? ` · ${t('expensed')}` : ''}
                </p>
              </div>
              <MaintenanceStatusBadge status={m.status} className="hidden shrink-0 sm:inline-flex" />
              {canManage && open ? (
                <>
                  <Button size="sm" variant="outline" className="shrink-0" onClick={() => setCompleting(m)}>
                    <CircleCheck data-icon="inline-start" /> {t('complete')}
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label={t('actions')}>
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem variant="destructive" onSelect={() => setCancelling(m)}>
                        <X /> {t('cancel')}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              ) : null}
            </li>
          );
        })}
      </ul>
      {completing ? <CompleteDialog item={completing} onClose={() => setCompleting(null)} /> : null}
      {cancelling ? <CancelMaintenanceDialog item={cancelling} onClose={() => setCancelling(null)} /> : null}
    </>
  );
}
