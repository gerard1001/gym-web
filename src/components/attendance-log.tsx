'use client';

import { CalendarCheck, LogOut, MoreHorizontal, QrCode, ShieldAlert, Undo2 } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { DoorStatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import type { AttendanceListQuery } from '@/features/attendance/api';
import { useAttendance, useCheckOut, useVoidVisit } from '@/features/attendance/queries';
import { useMe } from '@/features/auth/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDayShort, formatTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { AttendanceItem } from '@/shared';
import { useCanAct } from '@/features/saas/queries';

/**
 * The check-in log for a filter (a day on the Attendance page, or one member's visits on their
 * profile). Staff with attendance.checkin can undo a visit (with a reason) or record check-out.
 */
export function AttendanceLog({
  query,
  title,
  showDay = false,
  showMember = true,
  onPage,
  toolbar,
}: {
  query: AttendanceListQuery;
  title: React.ReactNode;
  /** Filters shown under the title, inside the card (day, branch, result…). */
  toolbar?: React.ReactNode;
  /** Show the day next to the time (lists spanning several days). */
  showDay?: boolean;
  showMember?: boolean;
  onPage?: (page: number) => void;
}) {
  const t = useTranslations('attendance.log');
  const { data: me } = useMe();
  const timezone = me?.tenant?.timezone ?? 'Africa/Kigali';
  const canAct = useCanAct('checkin', 'attendance.checkin');
  const { data, isPending, isFetching } = useAttendance(query);
  const [voiding, setVoiding] = useState<AttendanceItem | null>(null);
  const checkOut = useCheckOut();
  const page = data?.page ?? 1;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <Card>
      <CardHeader className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>{title}</CardTitle>
          {data ? (
            <div className="flex flex-wrap gap-2">
              <Badge variant="success" className="h-7">
                {t('visits', { count: data.totals.visits })}
              </Badge>
              <Badge variant="secondary" className="h-7">
                {t('members', { count: data.totals.members })}
              </Badge>
              {data.totals.refused ? (
                <Badge variant="destructive" className="h-7">
                  {t('refusedCount', { count: data.totals.refused })}
                </Badge>
              ) : null}
            </div>
          ) : null}
        </div>
        {toolbar}
      </CardHeader>
      <CardContent className={cn('transition-opacity', isFetching && 'opacity-60')}>
        {isPending || !data ? (
          <Skeleton className="h-48" />
        ) : !data.items.length ? (
          <Empty className="py-10">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CalendarCheck />
              </EmptyMedia>
              <EmptyTitle>{t('emptyTitle')}</EmptyTitle>
              <EmptyDescription>{t('emptyBody')}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <>
            <ul className="divide-y">
              {data.items.map((a) => {
                const voided = !!a.voidedAt;
                return (
                  <li key={a.id} className={cn('flex items-start gap-3 py-3', voided && 'opacity-60')}>
                    <span className="w-14 shrink-0 pt-0.5 text-right tabular-nums">
                      {showDay ? (
                        <span className="block text-caption text-muted-foreground">
                          {formatDayShort(
                            new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(
                              new Date(a.checkedInAt),
                            ),
                          )}
                        </span>
                      ) : null}
                      <span className="font-bold">{formatTime(a.checkedInAt, timezone)}</span>
                    </span>
                    <div className="min-w-0 flex-1">
                      {showMember ? (
                        <Link
                          href={`/members/${a.member.id}`}
                          className={cn(
                            'block truncate font-semibold hover:underline',
                            voided && 'line-through',
                          )}
                        >
                          {a.member.fullName}
                        </Link>
                      ) : null}
                      <p className="text-caption text-pretty text-muted-foreground">
                        {voided
                          ? t('voided', { reason: a.voidReason ?? '' })
                          : a.overrideReason
                            ? t('override', { reason: a.overrideReason })
                            : a.message}
                        {a.checkedOutAt
                          ? ` · ${t('left', { time: formatTime(a.checkedOutAt, timezone) })}`
                          : ''}
                        {a.recordedBy ? ` · ${a.recordedBy}` : ''}
                      </p>
                    </div>
                    {a.method === 'QR' ? (
                      <QrCode className="size-4 shrink-0 text-muted-foreground" aria-label={t('byQr')} />
                    ) : null}
                    {a.overrideReason && !voided ? (
                      <ShieldAlert className="size-4 shrink-0 text-warning" aria-label={t('overridden')} />
                    ) : null}
                    {a.allowed ? (
                      <DoorStatusBadge status={a.status} className="hidden sm:inline-flex" />
                    ) : (
                      <Badge variant="destructive">{t('refused')}</Badge>
                    )}
                    {canAct && a.allowed && !voided ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={t('actions')}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {!a.checkedOutAt ? (
                            <DropdownMenuItem
                              onSelect={() =>
                                checkOut.mutate(a.id, {
                                  onSuccess: () =>
                                    toast.success(t('checkedOut', { name: a.member.fullName })),
                                  onError: (err) => toast.error(errorMessage(err)),
                                })
                              }
                            >
                              <LogOut /> {t('checkOut')}
                            </DropdownMenuItem>
                          ) : null}
                          <DropdownMenuItem variant="destructive" onSelect={() => setVoiding(a)}>
                            <Undo2 /> {t('undo')}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : (
                      <span className="w-8" />
                    )}
                  </li>
                );
              })}
            </ul>
            {onPage && pages > 1 ? (
              <div className="mt-3 flex items-center justify-end gap-2 text-caption">
                <span className="text-muted-foreground">{t('page', { page, pages })}</span>
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
                  {t('previous')}
                </Button>
                <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>
                  {t('next')}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </CardContent>
      {voiding ? <VoidDialog visit={voiding} onClose={() => setVoiding(null)} /> : null}
    </Card>
  );
}

function VoidDialog({ visit, onClose }: { visit: AttendanceItem; onClose: () => void }) {
  const t = useTranslations('attendance.log');
  const tc = useTranslations('common');
  const voidVisit = useVoidVisit();
  const [reason, setReason] = useState('');
  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t('undoTitle', { name: visit.member.fullName })}
      description={visit.visitCounted ? t('undoBodyPack') : t('undoBody')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            variant="destructive"
            disabled={reason.trim().length < 3}
            loading={voidVisit.isPending}
            onClick={() =>
              voidVisit.mutate(
                { id: visit.id, reason: reason.trim() },
                {
                  onSuccess: () => {
                    toast.success(t('undone'));
                    onClose();
                  },
                  onError: (err) => toast.error(errorMessage(err)),
                },
              )
            }
          >
            {t('undo')}
          </Button>
        </>
      }
    >
      <Textarea
        autoFocus
        rows={3}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder={t('undoReason')}
        aria-label={t('undoReason')}
      />
    </ResponsiveDialog>
  );
}
