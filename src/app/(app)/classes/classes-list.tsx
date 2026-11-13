'use client';

import {
  Archive,
  ArchiveRestore,
  CalendarDays,
  CalendarPlus,
  Clock,
  MoreHorizontal,
  Pencil,
  Plus,
  Users,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { ArchivedBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useCan } from '@/features/auth/queries';
import { useClasses, useSaveClass } from '@/features/classes/queries';
import { errorMessage } from '@/lib/api/errors';
import { cn } from '@/lib/utils';
import type { GymClass, GymClassListItem } from '@/shared';

import { ClassDialog } from './class-dialog';
import { SessionsDialog } from './sessions-dialog';

export function ClassesList({ onCreate }: { onCreate?: () => void }) {
  const t = useTranslations('classes');
  const tc = useTranslations('common');
  const canManage = useCan('classes.manage');
  const [archived, setArchived] = useState(false);
  const { data: classes, isPending, isFetching } = useClasses(archived);
  const save = useSaveClass();
  const [editing, setEditing] = useState<GymClass | null>(null);
  const [planning, setPlanning] = useState<GymClass | null>(null);
  // archiving cancels the class's upcoming sessions and their bookings, so it is confirmed first
  const [archiving, setArchiving] = useState<GymClassListItem | null>(null);

  const setStatus = (c: GymClass, status: 'ACTIVE' | 'ARCHIVED') =>
    save.mutate(
      { id: c.id, body: { status } },
      {
        onSuccess: () =>
          toast.success(
            status === 'ARCHIVED'
              ? t('archivedToast', { name: c.name })
              : t('restoredToast', { name: c.name }),
          ),
        onError: (err) => toast.error(errorMessage(err)),
      },
    );

  return (
    <div className="space-y-3">
      <label className="flex items-center justify-end gap-2 text-caption font-semibold">
        <Switch checked={archived} onCheckedChange={setArchived} />
        {t('showArchived')}
      </label>
      {isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : !classes?.length ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CalendarDays />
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
            {classes.map((c) => {
              const isArchived = c.status === 'ARCHIVED';
              return (
                <li key={c.id} className={cn('flex items-center gap-3 p-4', isArchived && 'opacity-60')}>
                  <span
                    className="h-10 w-1.5 shrink-0 rounded-full bg-muted"
                    style={c.color ? { backgroundColor: c.color } : undefined}
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-bold">
                      <span className="truncate">{c.name}</span>
                      {isArchived ? <ArchivedBadge /> : null}
                    </p>
                    <p className="flex flex-wrap items-center gap-x-3 text-caption text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3.5" /> {t('minutes', { count: c.defaultDurationMinutes })}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="size-3.5" />
                        {c.defaultCapacity ? t('places', { count: c.defaultCapacity }) : t('noLimit')}
                      </span>
                      <span>{t('upcoming', { count: c.upcomingSessions })}</span>
                    </p>
                  </div>
                  {canManage ? (
                    <>
                      {!isArchived ? (
                        <Button variant="outline" size="sm" onClick={() => setPlanning(c)}>
                          <CalendarPlus data-icon="inline-start" />{' '}
                          <span className="hidden sm:inline">{t('addSessions')}</span>
                        </Button>
                      ) : null}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={t('actions')}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => setEditing(c)}>
                            <Pencil /> {t('edit')}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onSelect={() => (isArchived ? setStatus(c, 'ACTIVE') : setArchiving(c))}
                          >
                            {isArchived ? <ArchiveRestore /> : <Archive />}{' '}
                            {isArchived ? t('restore') : t('archive')}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </Card>
      )}
      {editing ? <ClassDialog gymClass={editing} onClose={() => setEditing(null)} /> : null}
      {planning ? <SessionsDialog gymClass={planning} onClose={() => setPlanning(null)} /> : null}
      {archiving ? (
        <ResponsiveDialog
          open
          onOpenChange={(o) => !o && setArchiving(null)}
          title={t('archiveTitle', { name: archiving.name })}
          description={
            archiving.upcomingSessions
              ? t('archiveBody', { count: archiving.upcomingSessions })
              : t('archiveBodyNone')
          }
          footer={
            <>
              <ResponsiveDialogClose>
                <Button variant="outline">{tc('cancel')}</Button>
              </ResponsiveDialogClose>
              <Button
                variant="destructive"
                loading={save.isPending}
                onClick={() => {
                  setStatus(archiving, 'ARCHIVED');
                  setArchiving(null);
                }}
              >
                {t('archiveConfirm')}
              </Button>
            </>
          }
        />
      ) : null}
    </div>
  );
}
