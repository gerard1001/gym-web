'use client';

import { Ban, CalendarClock, CircleCheck, Dumbbell, Pencil, Repeat, User, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { ResponsiveDialog } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useMe } from '@/features/auth/queries';
import { useSaveTask, useTaskActions } from '@/features/tasks/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDate, formatDateTime } from '@/lib/format';
import type { TaskItem } from '@/shared';

import { TaskPriorityBadge, TaskStatusBadge } from './task-badges';

type Mode = 'view' | 'blocked' | 'complete' | 'cancel';

export function TaskDetail({
  task,
  onEdit,
  onClose,
}: {
  task: TaskItem;
  onEdit: (t: TaskItem) => void;
  onClose: () => void;
}) {
  const t = useTranslations('tasks.detail');
  const tr = useTranslations('tasks.repeats');
  const ts = useTranslations('tasks.statuses');
  const { data: me } = useMe();
  const timezone = me?.tenant?.timezone ?? 'Africa/Kigali';
  const save = useSaveTask();
  const a = useTaskActions();
  const [x, setX] = useState(task);
  const [mode, setMode] = useState<Mode>('view');
  const [text, setText] = useState('');
  const open = x.status !== 'COMPLETED' && x.status !== 'CANCELLED';
  const onError = (err: unknown) => toast.error(errorMessage(err));

  const setStatus = (status: 'TODO' | 'IN_PROGRESS' | 'BLOCKED', blockedReason?: string) =>
    save.mutate(
      { id: x.id, body: { status, ...(status === 'BLOCKED' ? { blockedReason } : {}) } },
      {
        onSuccess: (next) => {
          setX(next as TaskItem);
          setMode('view');
        },
        onError,
      },
    );

  const meta: [React.ComponentType<{ className?: string }>, React.ReactNode][] = [
    [CalendarClock, x.dueDate ? t('due', { date: formatDate(x.dueDate) }) : t('noDue')],
    [UserRound, x.assignedTo ? t('assigned', { name: x.assignedTo.name }) : t('unassigned')],
  ];
  if (x.repeat !== 'NONE') meta.push([Repeat, tr(x.repeat)]);
  if (x.member)
    meta.push([
      User,
      <Link key="m" href={`/members/${x.member.id}`} className="font-semibold text-link hover:underline">
        {x.member.fullName}
      </Link>,
    ]);
  if (x.equipment)
    meta.push([
      Dumbbell,
      <Link key="e" href={`/equipment/${x.equipment.id}`} className="font-semibold text-link hover:underline">
        {x.equipment.name}
      </Link>,
    ]);

  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={x.title}
      description={
        <span className="flex flex-wrap gap-2">
          <TaskStatusBadge status={x.status} />
          <TaskPriorityBadge priority={x.priority} />
        </span>
      }
    >
      <div className="-mx-1 space-y-4 overflow-x-hidden px-1 pb-1 md:max-h-[65dvh] md:overflow-y-auto">
        {x.description ? <p className="text-body whitespace-pre-line">{x.description}</p> : null}
        <ul className="space-y-1.5 text-body">
          {meta.map(([Icon, value], i) => (
            <li key={i} className="flex items-center gap-2">
              <Icon className="size-4 shrink-0 text-muted-foreground" /> {value}
            </li>
          ))}
        </ul>
        {x.blockedReason ? (
          <p className="rounded-xl bg-warning-soft p-3 text-body text-warning-soft-foreground">
            {t('blockedBecause', { reason: x.blockedReason })}
          </p>
        ) : null}
        {x.status === 'COMPLETED' ? (
          <p className="rounded-xl bg-success-soft p-3 text-body text-success-soft-foreground">
            {t('completed', { name: x.completedBy ?? '', date: formatDateTime(x.completedAt, timezone) })}
            {x.completionNote ? ` · ${x.completionNote}` : ''}
          </p>
        ) : null}
        {x.cancelReason ? (
          <p className="rounded-xl bg-muted/50 p-3 text-body">
            {t('cancelledBecause', { reason: x.cancelReason })}
          </p>
        ) : null}
        <p className="text-caption text-muted-foreground">
          {t('createdBy', { name: x.createdBy ?? '—', date: formatDateTime(x.createdAt, timezone) })}
        </p>

        {mode !== 'view' ? (
          <div className="space-y-3 rounded-xl bg-muted/50 p-3">
            <Textarea
              autoFocus
              rows={2}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={
                mode === 'blocked'
                  ? t('blockedPlaceholder')
                  : mode === 'complete'
                    ? t('notePlaceholder')
                    : t('cancelPlaceholder')
              }
              aria-label={
                mode === 'blocked'
                  ? t('blockedPlaceholder')
                  : mode === 'complete'
                    ? t('notePlaceholder')
                    : t('cancelPlaceholder')
              }
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setMode('view')}>
                {t('back')}
              </Button>
              {mode === 'blocked' ? (
                <Button
                  loading={save.isPending}
                  onClick={() => setStatus('BLOCKED', text.trim() || undefined)}
                >
                  {t('markBlocked')}
                </Button>
              ) : mode === 'complete' ? (
                <Button
                  variant="pop"
                  loading={a.complete.isPending}
                  onClick={() =>
                    a.complete.mutate(
                      { id: x.id, note: text.trim() || undefined },
                      {
                        onSuccess: (r) => {
                          toast.success(
                            r.next ? t('doneNext', { date: formatDate(r.next.dueDate) }) : t('done'),
                          );
                          onClose();
                        },
                        onError,
                      },
                    )
                  }
                >
                  {t('complete')}
                </Button>
              ) : (
                <Button
                  variant="destructive"
                  disabled={text.trim().length < 3}
                  loading={a.cancel.isPending}
                  onClick={() =>
                    a.cancel.mutate(
                      { id: x.id, reason: text.trim() },
                      {
                        onSuccess: () => {
                          toast.success(t('cancelled'));
                          onClose();
                        },
                        onError,
                      },
                    )
                  }
                >
                  {t('cancel')}
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {open && x.can.changeStatus ? (
              <ToggleGroup
                type="single"
                variant="outline"
                className="flex-wrap"
                value={x.status}
                onValueChange={(v) => {
                  if (!v || v === x.status) return;
                  setText('');
                  if (v === 'BLOCKED') setMode('blocked');
                  else setStatus(v as 'TODO' | 'IN_PROGRESS');
                }}
              >
                {(['TODO', 'IN_PROGRESS', 'BLOCKED'] as const).map((s) => (
                  <ToggleGroupItem key={s} value={s} className="px-3">
                    {ts(s)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {open && x.can.complete ? (
                <Button
                  variant="pop"
                  onClick={() => {
                    setText('');
                    setMode('complete');
                  }}
                >
                  <CircleCheck data-icon="inline-start" /> {t('complete')}
                </Button>
              ) : null}
              {x.status === 'COMPLETED' && x.can.changeStatus ? (
                <Button variant="outline" loading={save.isPending} onClick={() => setStatus('TODO')}>
                  {t('reopen')}
                </Button>
              ) : null}
              {x.can.edit && x.status !== 'CANCELLED' ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    onClose();
                    onEdit(x);
                  }}
                >
                  <Pencil data-icon="inline-start" /> {t('edit')}
                </Button>
              ) : null}
              {open && x.can.cancel ? (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setText('');
                    setMode('cancel');
                  }}
                >
                  <Ban data-icon="inline-start" /> {x.repeat !== 'NONE' ? t('cancelSeries') : t('cancel')}
                </Button>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </ResponsiveDialog>
  );
}
