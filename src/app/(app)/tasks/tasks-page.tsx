'use client';

import { Circle, CircleCheck, Dumbbell, ListTodo, Plus, Repeat, Search, User } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/page-header';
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
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useCan } from '@/features/auth/queries';
import { useStaff } from '@/features/staff/queries';
import { useTaskActions, useTasks } from '@/features/tasks/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { errorMessage } from '@/lib/api/errors';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { TASK_PRIORITIES, TASK_STATUSES, type TaskItem, type TaskPriority } from '@/shared';

import { TaskPriorityBadge, TaskStatusBadge } from './task-badges';
import { TaskDetail } from './task-detail';
import { TaskDialog } from './task-dialog';

const STATUS_FILTERS = ['open', ...TASK_STATUSES, 'all'] as const;
const DUE_FILTERS = ['overdue', 'today', 'week', 'none'] as const;

/** Staff to-dos: mine by default, everyone's for managers. Filters live in the URL. */
export function TasksPage() {
  const t = useTranslations('tasks');
  const canManage = useCan('tasks.manage');
  const canSeeStaff = useCan('staff.manage');
  const { data: staff } = useStaff(canManage && canSeeStaff);
  const [params, setParams] = useQueryStates(
    {
      status: parseAsStringLiteral(STATUS_FILTERS).withDefault('open'),
      // managers: '' = everyone; others always see their own
      who: parseAsString.withDefault(''),
      due: parseAsStringLiteral(DUE_FILTERS),
      priority: parseAsStringLiteral(TASK_PRIORITIES),
      q: parseAsString.withDefault(''),
    },
    { history: 'replace' },
  );
  const [text, setText] = useState(params.q);
  const q = useDebouncedValue(text, 300);
  const { data, isPending, isFetching } = useTasks({
    status: params.status,
    assignedTo: canManage && params.who ? params.who : undefined,
    due: params.due ?? undefined,
    priority: params.priority ?? undefined,
    q: q || undefined,
    pageSize: 100,
  });
  const { complete } = useTaskActions();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<TaskItem | null>(null);
  const [viewing, setViewing] = useState<TaskItem | null>(null);
  const c = data?.counts;

  const tile = (
    label: string,
    value: number | undefined,
    due: (typeof DUE_FILTERS)[number] | null,
    tone?: string,
  ) => (
    <button
      type="button"
      onClick={() => void setParams({ due: params.due === due ? null : due, status: null })}
      className={cn(
        'rounded-2xl bg-card p-4 text-left ring-1 ring-foreground/8 hover:bg-muted/50',
        params.due === due && due && 'ring-2 ring-ring',
      )}
    >
      <p className="text-caption text-muted-foreground">{label}</p>
      <p className={cn('mt-1 text-h3 tabular-nums', value ? tone : undefined)}>{value ?? '—'}</p>
    </button>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={canManage ? t('subtitleManager') : t('subtitle')}
        actions={
          <Button variant="pop" onClick={() => setCreating(true)}>
            <Plus data-icon="inline-start" /> {t('new')}
          </Button>
        }
      />

      <div className="grid grid-cols-3 gap-3">
        {tile(t('counts.open'), c?.open, null)}
        {tile(t('counts.overdue'), c?.overdue, 'overdue', 'text-destructive-soft-foreground')}
        {tile(t('counts.today'), c?.dueToday, 'today', 'text-warning-soft-foreground')}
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
              void setParams({ q: e.target.value || null });
            }}
            placeholder={t('search')}
            aria-label={t('search')}
          />
        </InputGroup>
        <Select
          value={params.status}
          onValueChange={(v) =>
            void setParams({ status: v === 'open' ? null : (v as (typeof STATUS_FILTERS)[number]) })
          }
        >
          <SelectTrigger className="w-full sm:w-40" aria-label={t('status')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_FILTERS.map((s) => (
              <SelectItem key={s} value={s}>
                {s === 'open' || s === 'all' ? t(`filters.${s}`) : t(`statuses.${s}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {canManage ? (
          <Select
            value={params.who || 'everyone'}
            onValueChange={(v) => void setParams({ who: v === 'everyone' ? null : v })}
          >
            <SelectTrigger className="w-full sm:w-48" aria-label={t('assignee')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="everyone">{t('filters.everyone')}</SelectItem>
              <SelectItem value="me">{t('filters.me')}</SelectItem>
              <SelectItem value="unassigned">{t('filters.unassigned')}</SelectItem>
              {(staff?.staff ?? [])
                .filter((s) => s.status === 'ACTIVE')
                .map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.fullName}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        ) : null}
        <Select
          value={params.due ?? 'any'}
          onValueChange={(v) =>
            void setParams({ due: v === 'any' ? null : (v as (typeof DUE_FILTERS)[number]) })
          }
        >
          <SelectTrigger className="w-full sm:w-40" aria-label={t('due')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="any">{t('filters.anyDate')}</SelectItem>
            {DUE_FILTERS.map((d) => (
              <SelectItem key={d} value={d}>
                {t(`filters.due.${d}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={params.priority ?? 'any'}
          onValueChange={(v) => void setParams({ priority: v === 'any' ? null : (v as TaskPriority) })}
        >
          <SelectTrigger className="w-full sm:w-36" aria-label={t('priority')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="any">{t('filters.anyPriority')}</SelectItem>
            {TASK_PRIORITIES.map((p) => (
              <SelectItem key={p} value={p}>
                {t(`priorities.${p}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isPending || !data ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : !data.items.length ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ListTodo />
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
            {data.items.map((x) => {
              const open = x.status !== 'COMPLETED' && x.status !== 'CANCELLED';
              const busy = complete.isPending && complete.variables?.id === x.id;
              return (
                <li key={x.id} className={cn('flex items-start gap-3 p-4', !open && 'opacity-60')}>
                  {open && x.can.complete ? (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="mt-0.5 shrink-0 rounded-full text-muted-foreground hover:text-success"
                      aria-label={t('markDone', { title: x.title })}
                      loading={busy}
                      onClick={() =>
                        complete.mutate(
                          { id: x.id },
                          {
                            onSuccess: (r) =>
                              toast.success(
                                r.next
                                  ? t('doneNext', { date: formatDate(r.next.dueDate) })
                                  : t('done', { title: x.title }),
                              ),
                            onError: (err) => toast.error(errorMessage(err)),
                          },
                        )
                      }
                    >
                      {busy ? null : <Circle />}
                    </Button>
                  ) : (
                    <span className="mt-1.5 shrink-0 text-success">
                      {x.status === 'COMPLETED' ? (
                        <CircleCheck className="size-5" />
                      ) : (
                        <Circle className="size-5 text-muted-foreground" />
                      )}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setViewing(x)}
                    className="min-w-0 flex-1 space-y-1 text-left"
                  >
                    <span className={cn('block font-semibold', x.status === 'COMPLETED' && 'line-through')}>
                      {x.title}
                    </span>
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-muted-foreground">
                      {x.dueDate ? (
                        <span
                          className={cn(
                            x.overdue && 'font-bold text-destructive-soft-foreground',
                            x.dueToday && 'font-bold text-warning-soft-foreground',
                          )}
                        >
                          {x.overdue
                            ? t('overdueSince', { date: formatDate(x.dueDate) })
                            : x.dueToday
                              ? t('dueToday')
                              : formatDate(x.dueDate)}
                        </span>
                      ) : null}
                      {x.repeat !== 'NONE' ? (
                        <span className="inline-flex items-center gap-1">
                          <Repeat className="size-3.5" /> {t(`repeats.${x.repeat}`)}
                        </span>
                      ) : null}
                      {canManage ? <span>{x.assignedTo?.name ?? t('unassigned')}</span> : null}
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
                  <TaskPriorityBadge priority={x.priority} className="shrink-0" />
                  {x.status !== 'TODO' ? (
                    <TaskStatusBadge status={x.status} className="hidden shrink-0 sm:inline-flex" />
                  ) : null}
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {creating ? <TaskDialog onClose={() => setCreating(false)} /> : null}
      {editing ? <TaskDialog task={editing} onClose={() => setEditing(null)} /> : null}
      {viewing ? <TaskDetail task={viewing} onEdit={setEditing} onClose={() => setViewing(null)} /> : null}
    </div>
  );
}
