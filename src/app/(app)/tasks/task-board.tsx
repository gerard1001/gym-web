'use client';

import { CheckCircle2, Dumbbell, GripVertical, MoreHorizontal, Repeat, User } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Textarea } from '@/components/ui/textarea';
import { useMoveTask, useTaskActions } from '@/features/tasks/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDate, initials } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { TaskItem, TaskStatus } from '@/shared';

import { TaskPriorityBadge } from './task-badges';

export const BOARD_COLUMNS = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'COMPLETED'] as const;
type Column = (typeof BOARD_COLUMNS)[number];

const COLUMN_TONE: Record<Column, string> = {
  TODO: 'bg-neutral-soft text-neutral-soft-foreground',
  IN_PROGRESS: 'bg-info-soft text-info-soft-foreground',
  BLOCKED: 'bg-warning-soft text-warning-soft-foreground',
  COMPLETED: 'bg-success-soft text-success-soft-foreground',
};

/** A move that needs a word first: Done (optional note) or Blocked (a reason). */
type Pending = { task: TaskItem; to: 'COMPLETED' | 'BLOCKED' };

/**
 * Tasks as a board: To do / In progress / Blocked / Done. Drag a card to another column (desktop),
 * or use its "Move to" menu (phones, keyboard). Nothing is finished by a stray tap: Done asks first.
 */
export function TaskBoard({
  open,
  done,
  showAssignee,
  onOpen,
}: {
  open: TaskItem[];
  done: TaskItem[];
  showAssignee: boolean;
  onOpen: (task: TaskItem) => void;
}) {
  const t = useTranslations('tasks');
  const [dragging, setDragging] = useState<TaskItem | null>(null);
  const [over, setOver] = useState<Column | null>(null);
  const move = useTaskMove();
  const columns: Record<Column, TaskItem[]> = {
    TODO: open.filter((x) => x.status === 'TODO'),
    IN_PROGRESS: open.filter((x) => x.status === 'IN_PROGRESS'),
    BLOCKED: open.filter((x) => x.status === 'BLOCKED'),
    COMPLETED: done,
  };

  return (
    <>
      {/* phones: columns side by side, swipe sideways; desktop: four columns */}
      <div className="-mx-4 scroll-subtle flex snap-x gap-3 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
        {BOARD_COLUMNS.map((col) => (
          <section
            key={col}
            aria-label={t(`statuses.${col}`)}
            onDragOver={(e) => {
              if (!dragging || dragging.status === col) return;
              e.preventDefault();
              setOver(col);
            }}
            onDragLeave={() => setOver((o) => (o === col ? null : o))}
            onDrop={(e) => {
              e.preventDefault();
              setOver(null);
              if (dragging && dragging.status !== col) move.to(dragging, col);
              setDragging(null);
            }}
            className={cn(
              'flex w-[17rem] shrink-0 snap-start flex-col gap-2 rounded-2xl bg-muted/60 p-2 transition-colors lg:w-auto',
              over === col && 'bg-accent ring-2 ring-primary',
            )}
          >
            <header className="flex items-center justify-between px-1.5 pt-1">
              <span className={cn('rounded-full px-2.5 py-0.5 text-caption font-bold', COLUMN_TONE[col])}>
                {t(`statuses.${col}`)}
              </span>
              <span className="text-caption font-semibold text-muted-foreground tabular-nums">
                {columns[col].length}
              </span>
            </header>
            <ul className="flex min-h-24 flex-col gap-2">
              {columns[col].map((x) => (
                <TaskCard
                  key={x.id}
                  task={x}
                  showAssignee={showAssignee}
                  onOpen={() => onOpen(x)}
                  onDragStart={() => setDragging(x)}
                  onDragEnd={() => {
                    setDragging(null);
                    setOver(null);
                  }}
                  onMove={(to) => move.to(x, to)}
                />
              ))}
              {!columns[col].length ? (
                <li className="grid flex-1 place-items-center rounded-xl border-2 border-dashed border-border/70 p-4 text-center text-caption text-muted-foreground">
                  {t(`board.empty.${col}`)}
                </li>
              ) : null}
            </ul>
          </section>
        ))}
      </div>
      {move.pending ? <MoveDialog pending={move.pending} onClose={move.clear} /> : null}
    </>
  );
}

/** Moves straight to To do / In progress; asks first for Done and Blocked. */
function useTaskMove() {
  const t = useTranslations('tasks');
  const mutation = useMoveTask();
  const [pending, setPending] = useState<Pending | null>(null);
  return {
    pending,
    clear: () => setPending(null),
    to: (task: TaskItem, to: TaskStatus) => {
      if (to === 'COMPLETED' || to === 'BLOCKED') return setPending({ task, to });
      if (to === 'CANCELLED') return;
      mutation.mutate(
        { id: task.id, status: to },
        {
          onSuccess: () =>
            toast.success(t('board.moved', { title: task.title, status: t(`statuses.${to}`) })),
          onError: (err) => toast.error(errorMessage(err)),
        },
      );
    },
  };
}

/** "Move to…" for phones and keyboards (and anyone who'd rather not drag). */
export function MoveMenu({ task: x, onMove }: { task: TaskItem; onMove: (to: TaskStatus) => void }) {
  const t = useTranslations('tasks');
  if (!x.can.changeStatus && !x.can.complete) return null;
  const targets = BOARD_COLUMNS.filter(
    (c) => c !== x.status && (c === 'COMPLETED' ? x.can.complete : x.can.changeStatus),
  );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={t('board.moveLabel', { title: x.title })}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{t('board.moveTo')}</DropdownMenuLabel>
        {targets.map((c) => (
          <DropdownMenuItem key={c} onSelect={() => onMove(c)}>
            {c === 'COMPLETED' ? <CheckCircle2 /> : null} {t(`statuses.${c}`)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function TaskCard({
  task: x,
  showAssignee,
  onOpen,
  onDragStart,
  onDragEnd,
  onMove,
}: {
  task: TaskItem;
  showAssignee: boolean;
  onOpen: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  onMove: (to: TaskStatus) => void;
}) {
  const t = useTranslations('tasks');
  const movable = x.can.changeStatus || x.can.complete;
  const done = x.status === 'COMPLETED';
  return (
    <li
      draggable={movable}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', x.id);
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      className={cn(
        'group rounded-xl bg-card p-3 shadow-xs ring-1 ring-foreground/8 transition hover:ring-brand-300',
        movable && 'cursor-grab active:cursor-grabbing',
        x.overdue && 'border-l-4 border-l-destructive',
      )}
    >
      <div className="flex items-start gap-1">
        {movable ? (
          <GripVertical
            className="mt-0.5 hidden size-4 shrink-0 text-muted-foreground/50 lg:block"
            aria-hidden
          />
        ) : null}
        <button type="button" onClick={onOpen} className="min-w-0 flex-1 space-y-1.5 text-left">
          <span className={cn('block font-semibold', done && 'text-muted-foreground line-through')}>
            {x.title}
          </span>
          {x.status === 'BLOCKED' && x.blockedReason ? (
            <span className="block text-caption text-warning-soft-foreground">{x.blockedReason}</span>
          ) : null}
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-caption text-muted-foreground">
            {x.dueDate ? (
              <span
                className={cn(
                  'rounded-md px-1.5 py-0.5',
                  x.overdue && !done && 'bg-destructive-soft font-bold text-destructive-soft-foreground',
                  x.dueToday && !done && 'bg-warning-soft font-bold text-warning-soft-foreground',
                )}
              >
                {x.overdue && !done
                  ? t('overdueSince', { date: formatDate(x.dueDate) })
                  : x.dueToday
                    ? t('dueToday')
                    : formatDate(x.dueDate)}
              </span>
            ) : null}
            {x.repeat !== 'NONE' ? (
              <Repeat className="size-3.5" aria-label={t(`repeats.${x.repeat}`)} />
            ) : null}
            {x.member ? (
              <span className="inline-flex items-center gap-1">
                <User className="size-3.5" /> {x.member.fullName}
              </span>
            ) : null}
            {x.equipment ? (
              <span className="inline-flex items-center gap-1">
                <Dumbbell className="size-3.5" /> {x.equipment.name}
              </span>
            ) : null}
          </span>
        </button>
        <MoveMenu task={x} onMove={onMove} />
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <TaskPriorityBadge priority={x.priority} />
        {showAssignee ? (
          x.assignedTo ? (
            <span
              title={x.assignedTo.name}
              className="ml-auto grid size-6 place-items-center rounded-full bg-accent text-[0.625rem] font-bold text-accent-foreground"
            >
              {initials(x.assignedTo.name)}
            </span>
          ) : (
            <span className="ml-auto text-caption text-muted-foreground">{t('unassigned')}</span>
          )
        ) : null}
      </div>
    </li>
  );
}

/** Done: confirm, with an optional note. Blocked: why. */
export function MoveDialog({ pending: { task, to }, onClose }: { pending: Pending; onClose: () => void }) {
  const t = useTranslations('tasks');
  const tc = useTranslations('common');
  const { complete } = useTaskActions();
  const move = useMoveTask();
  const [text, setText] = useState('');
  const done = to === 'COMPLETED';
  const busy = complete.isPending || move.isPending;
  const error = complete.error ?? move.error;
  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={
        done ? t('board.doneTitle', { title: task.title }) : t('board.blockedTitle', { title: task.title })
      }
      description={done && task.repeat !== 'NONE' ? t('board.doneRepeats') : undefined}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            disabled={!done && text.trim().length < 3}
            loading={busy}
            onClick={() =>
              done
                ? complete.mutate(
                    { id: task.id, note: text.trim() || undefined },
                    {
                      onSuccess: (r) => {
                        toast.success(
                          r.next
                            ? t('doneNext', { date: formatDate(r.next.dueDate) })
                            : t('done', { title: task.title }),
                        );
                        onClose();
                      },
                    },
                  )
                : move.mutate(
                    { id: task.id, status: 'BLOCKED', blockedReason: text.trim() },
                    { onSuccess: () => (toast.success(t('board.blocked')), onClose()) },
                  )
            }
          >
            {done ? t('board.markDone') : t('board.markBlocked')}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Textarea
          autoFocus
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={done ? t('board.notePlaceholder') : t('board.reasonPlaceholder')}
          aria-label={done ? t('board.notePlaceholder') : t('board.reasonPlaceholder')}
        />
        <FormError message={error ? errorMessage(error) : undefined} />
      </div>
    </ResponsiveDialog>
  );
}

export { useTaskMove };
