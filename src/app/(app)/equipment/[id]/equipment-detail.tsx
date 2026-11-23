'use client';

import {
  Archive,
  ArrowLeft,
  Camera,
  CalendarPlus,
  CircleCheck,
  Dumbbell,
  ListTodo,
  MoreHorizontal,
  Pencil,
  TriangleAlert,
  Wrench,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { Money } from '@/components/money';
import { EquipmentStatusBadge, ServiceStateBadge } from '@/components/status-badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { useCan } from '@/features/auth/queries';
import {
  useEquipment,
  useEquipmentActions,
  useEquipmentList,
  useSaveEquipment,
} from '@/features/equipment/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDate } from '@/lib/format';
import type { EquipmentStatus } from '@/shared';

import { TaskDialog } from '../../tasks/task-dialog';
import { EquipmentDialog } from '../equipment-dialog';
import { FaultDialog, ScheduleDialog } from '../maintenance-dialogs';
import { MaintenanceRows } from '../maintenance-list';

export function EquipmentDetailView() {
  const t = useTranslations('equipment.detail');
  const { id } = useParams<{ id: string }>();
  const { data: e, isPending } = useEquipment(id);
  const { data: list } = useEquipmentList({});
  const canReport = useCan('equipment.report');
  const canManage = useCan('equipment.manage');
  const save = useSaveEquipment();
  const { uploadPhoto } = useEquipmentActions(id);
  const fileRef = useRef<HTMLInputElement>(null);
  const [dialog, setDialog] = useState<'edit' | 'fault' | 'schedule' | 'task' | null>(null);

  if (isPending || !e) return <Skeleton className="h-[32rem] rounded-2xl" />;
  const retired = e.status === 'RETIRED';
  const setStatus = (status: EquipmentStatus, done: string) =>
    save.mutate(
      { id: e.id, body: { status } },
      { onSuccess: () => toast.success(done), onError: (err) => toast.error(errorMessage(err)) },
    );

  const facts: [string, React.ReactNode][] = [
    [t('category'), e.category ?? '—'],
    [t('makeModel'), [e.brand, e.model].filter(Boolean).join(' ') || '—'],
    [t('serial'), e.serialNumber ?? '—'],
    [t('branch'), e.branch?.name ?? '—'],
    [t('bought'), e.purchaseDate ? formatDate(e.purchaseDate) : '—'],
    [t('price'), e.purchaseCost !== null ? <Money amount={e.purchaseCost} currency={e.currency} /> : '—'],
    [
      t('warranty'),
      e.warrantyExpiresOn
        ? e.underWarranty
          ? t('warrantyUntil', { date: formatDate(e.warrantyExpiresOn) })
          : t('warrantyEnded', { date: formatDate(e.warrantyExpiresOn) })
        : '—',
    ],
    [t('maintenanceCost'), <Money key="mc" amount={e.maintenanceCost} currency={e.currency} />],
  ];

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/equipment">
          <ArrowLeft data-icon="inline-start" /> {t('back')}
        </Link>
      </Button>

      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <div className="relative w-fit">
          {e.photoUrl ? (
            <Image
              src={e.photoUrl}
              alt={e.name}
              width={112}
              height={112}
              // a private file (needs the session cookie): the browser fetches it, not the optimiser
              unoptimized
              className="size-28 rounded-2xl object-cover ring-1 ring-foreground/8"
            />
          ) : (
            <span className="grid size-28 place-items-center rounded-2xl bg-accent text-accent-foreground">
              <Dumbbell className="size-10" />
            </span>
          )}
          {canManage && !retired ? (
            <>
              <Button
                size="icon-sm"
                variant="secondary"
                className="absolute -right-2 -bottom-2 rounded-full shadow"
                aria-label={t('photo')}
                loading={uploadPhoto.isPending}
                onClick={() => fileRef.current?.click()}
              >
                {uploadPhoto.isPending ? null : <Camera />}
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                className="hidden"
                onChange={(ev) => {
                  const file = ev.target.files?.[0];
                  ev.target.value = '';
                  if (file)
                    uploadPhoto.mutate(file, {
                      onSuccess: () => toast.success(t('photoSaved')),
                      onError: (err) => toast.error(errorMessage(err)),
                    });
                }}
              />
            </>
          ) : null}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <h1 className="text-h1 break-words">{e.name}</h1>
          <div className="flex flex-wrap gap-2">
            <EquipmentStatusBadge status={e.status} />
            <ServiceStateBadge
              state={e.serviceState}
              detail={
                e.daysUntilService !== null
                  ? e.daysUntilService < 0
                    ? t('daysLate', { count: -e.daysUntilService })
                    : t('inDays', { count: e.daysUntilService })
                  : undefined
              }
            />
          </div>
          {e.serviceIntervalDays ? (
            <p className="text-caption text-muted-foreground">
              {t('schedule', { days: e.serviceIntervalDays })}
              {e.nextServiceDue ? ` · ${t('nextDue', { date: formatDate(e.nextServiceDue) })}` : ''}
            </p>
          ) : null}
        </div>
        {!retired ? (
          <div className="flex flex-wrap gap-2">
            {canReport ? (
              <Button variant="destructive" onClick={() => setDialog('fault')}>
                <TriangleAlert data-icon="inline-start" /> {t('reportFault')}
              </Button>
            ) : null}
            {canManage ? (
              <>
                <Button variant="outline" onClick={() => setDialog('schedule')}>
                  <CalendarPlus data-icon="inline-start" /> {t('plan')}
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="icon" aria-label={t('more')}>
                      <MoreHorizontal />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => setDialog('task')}>
                      <ListTodo /> {t('addTask')}
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setDialog('edit')}>
                      <Pencil /> {t('edit')}
                    </DropdownMenuItem>
                    {e.status === 'OUT_OF_ORDER' ? (
                      <DropdownMenuItem onSelect={() => setStatus('ACTIVE', t('backInUse'))}>
                        <CircleCheck /> {t('markInUse')}
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem onSelect={() => setStatus('OUT_OF_ORDER', t('nowOutOfOrder'))}>
                        <Wrench /> {t('markOutOfOrder')}
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => setStatus('RETIRED', t('retiredToast'))}
                    >
                      <Archive /> {t('retire')}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : null}
          </div>
        ) : canManage ? (
          <Button variant="outline" onClick={() => setStatus('ACTIVE', t('backInUse'))}>
            <CircleCheck data-icon="inline-start" /> {t('unretire')}
          </Button>
        ) : null}
      </div>

      {retired ? (
        <Alert variant="neutral">
          <Archive />
          <AlertDescription>{t('retiredNote', { date: formatDate(e.retiredAt) })}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <Card>
          <CardHeader>
            <CardTitle>{t('details')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-2 text-body">
              {facts.map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-caption text-muted-foreground">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            {e.notes ? (
              <p className="rounded-xl bg-muted/50 p-3 text-body whitespace-pre-line">{e.notes}</p>
            ) : null}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('history', { count: e.maintenance.length })}</CardTitle>
          </CardHeader>
          <CardContent>
            <MaintenanceRows items={e.maintenance} showEquipment={false} />
          </CardContent>
        </Card>
      </div>

      {dialog === 'edit' ? (
        <EquipmentDialog item={e} categories={list?.categories ?? []} onClose={() => setDialog(null)} />
      ) : null}
      {dialog === 'task' ? (
        <TaskDialog preset={{ equipmentId: e.id }} onClose={() => setDialog(null)} />
      ) : null}
      {dialog === 'fault' ? <FaultDialog equipment={e} onClose={() => setDialog(null)} /> : null}
      {dialog === 'schedule' ? <ScheduleDialog equipment={e} onClose={() => setDialog(null)} /> : null}
    </div>
  );
}
