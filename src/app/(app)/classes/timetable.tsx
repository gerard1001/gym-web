'use client';

import { CalendarPlus, ChevronLeft, ChevronRight, Clock, Plus, UserRound, Users } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { parseAsBoolean, parseAsString, useQueryStates } from 'nuqs';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useCan, useMe } from '@/features/auth/queries';
import { useClasses, useTimetable } from '@/features/classes/queries';
import { formatDate, formatDayShort } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type ClassSession, type GymClass, addDays, todayInTimezone } from '@/shared';

import { SessionsDialog } from './sessions-dialog';

/** "18:00" from a gym-time timestamp like "2026-11-20T18:00:00+02:00" (already in gym time). */
export const clock = (stamp: string) => stamp.slice(11, 16);

/** Seven days at a time, as an agenda (reads well on a phone at the front desk). */
export function Timetable({ onCreateClass }: { onCreateClass?: () => void }) {
  const t = useTranslations('classes.timetable');
  const canManage = useCan('classes.manage');
  const { data: me } = useMe();
  const today = todayInTimezone(me?.tenant?.timezone ?? 'Africa/Kigali');
  const [params, setParams] = useQueryStates(
    {
      from: parseAsString.withDefault(''),
      class: parseAsString.withDefault(''),
      mine: parseAsBoolean.withDefault(false),
      cancelled: parseAsBoolean.withDefault(false),
    },
    { history: 'replace' },
  );
  const from = params.from || today;
  const to = addDays(from, 6);
  const { data: classes = [] } = useClasses();
  const { data, isPending, isFetching } = useTimetable({
    from,
    to,
    classId: params.class || undefined,
    trainerId: params.mine ? 'me' : undefined,
    includeCancelled: params.cancelled ? 'true' : undefined,
  });
  const [planning, setPlanning] = useState<GymClass | null>(null);
  const setFrom = (d: string) => void setParams({ from: d === today ? null : d });

  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  const byDay = new Map<string, ClassSession[]>();
  for (const s of data?.items ?? []) byDay.set(s.date, [...(byDay.get(s.date) ?? []), s]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label={t('prevWeek')}
          onClick={() => setFrom(addDays(from, -7))}
        >
          <ChevronLeft />
        </Button>
        <span className="min-w-44 text-center font-bold">
          {formatDate(from)} – {formatDate(to)}
        </span>
        <Button
          variant="outline"
          size="icon"
          aria-label={t('nextWeek')}
          onClick={() => setFrom(addDays(from, 7))}
        >
          <ChevronRight />
        </Button>
        {from !== today ? (
          <Button variant="ghost" onClick={() => setFrom(today)}>
            {t('today')}
          </Button>
        ) : null}
        <Select
          value={params.class || 'all'}
          onValueChange={(v) => void setParams({ class: v === 'all' ? null : v })}
        >
          <SelectTrigger className="w-full sm:ml-auto sm:w-48" aria-label={t('class')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('allClasses')}</SelectItem>
            {classes.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {canManage && classes.length ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <CalendarPlus data-icon="inline-start" /> {t('plan')}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>{t('planWhich')}</DropdownMenuLabel>
              {classes.map((c) => (
                <DropdownMenuItem key={c.id} onSelect={() => setPlanning(c)}>
                  <ColorDot color={c.color} /> {c.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-4 text-caption font-semibold">
        <label className="flex items-center gap-2">
          <Switch checked={params.mine} onCheckedChange={(v) => void setParams({ mine: v || null })} />
          {t('mine')}
        </label>
        <label className="flex items-center gap-2">
          <Switch
            checked={params.cancelled}
            onCheckedChange={(v) => void setParams({ cancelled: v || null })}
          />
          {t('showCancelled')}
        </label>
      </div>

      {isPending || !data ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : !classes.length && !data.items.length ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CalendarPlus />
            </EmptyMedia>
            <EmptyTitle>{t('noClassesTitle')}</EmptyTitle>
            <EmptyDescription>{t('noClassesBody')}</EmptyDescription>
          </EmptyHeader>
          {onCreateClass ? (
            <EmptyContent>
              <Button variant="pop" onClick={onCreateClass}>
                <Plus data-icon="inline-start" /> {t('createClass')}
              </Button>
            </EmptyContent>
          ) : null}
        </Empty>
      ) : (
        <div
          className={cn(
            'grid gap-3 transition-opacity md:grid-cols-2 xl:grid-cols-3',
            isFetching && 'opacity-60',
          )}
        >
          {days.map((day) => {
            const sessions = byDay.get(day) ?? [];
            return (
              <section key={day} className="rounded-2xl bg-card p-3 ring-1 ring-foreground/8">
                <h3
                  className={cn('mb-2 flex items-center gap-2 px-1 font-bold', day === today && 'text-link')}
                >
                  {formatDayShort(day)}
                  {day === today ? <Badge variant="info">{t('today')}</Badge> : null}
                </h3>
                {sessions.length ? (
                  <ul className="space-y-2">
                    {sessions.map((s) => (
                      <li key={s.id}>
                        <SessionCard session={s} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-1 pb-1 text-caption text-muted-foreground">{t('nothing')}</p>
                )}
              </section>
            );
          })}
        </div>
      )}
      {planning ? <SessionsDialog gymClass={planning} onClose={() => setPlanning(null)} /> : null}
    </div>
  );
}

export function ColorDot({ color, className }: { color: string | null; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('inline-block size-2.5 shrink-0 rounded-full bg-muted-foreground', className)}
      style={color ? { backgroundColor: color } : undefined}
    />
  );
}

function SessionCard({ session: s }: { session: ClassSession }) {
  const t = useTranslations('classes.timetable');
  const cancelled = s.status === 'CANCELLED';
  const full = s.spotsLeft === 0;
  return (
    <Link
      href={`/classes/sessions/${s.id}`}
      className={cn(
        'flex gap-3 rounded-xl border bg-background p-3 hover:bg-muted/50',
        cancelled && 'opacity-60',
      )}
    >
      <span
        aria-hidden
        className="w-1 shrink-0 rounded-full bg-muted-foreground"
        style={s.class.color ? { backgroundColor: s.class.color } : undefined}
      />
      <span className="min-w-0 flex-1 space-y-1">
        <span className="flex items-center gap-2">
          <span className={cn('truncate font-bold', cancelled && 'line-through')}>{s.class.name}</span>
          {cancelled ? (
            <Badge variant="neutral">{t('cancelled')}</Badge>
          ) : full ? (
            <Badge variant="warning">{t('full')}</Badge>
          ) : null}
        </span>
        <span className="flex flex-wrap items-center gap-x-3 text-caption text-muted-foreground">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="size-3.5" /> {clock(s.startsAt)}–{clock(s.endsAt)}
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Users className="size-3.5" />
            {s.capacity
              ? t('booked', { booked: s.booked, capacity: s.capacity })
              : t('bookedNoLimit', { booked: s.booked })}
            {s.waitlisted ? ` · ${t('waitlisted', { count: s.waitlisted })}` : ''}
          </span>
          {s.trainer?.name ? (
            <span className="inline-flex items-center gap-1">
              <UserRound className="size-3.5" /> {s.trainer.name}
            </span>
          ) : null}
        </span>
      </span>
    </Link>
  );
}
