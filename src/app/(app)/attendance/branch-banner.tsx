'use client';

import { Check, MapPin } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { WaveBackdrop } from '@/components/wave-surface';
import { cn } from '@/lib/utils';
import type { BranchListItem } from '@/shared';

type Opening = { state: 'OPEN' | 'OUTSIDE_HOURS' | 'CLOSED'; label: string };

/** Today's hours at a branch, in gym time, from its weekly hours (closures aren't known here). */
function todayAt(branch: BranchListItem, timeZone: string) {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  const time = `${get('hour')}:${get('minute')}`;
  const day = branch.hours.find((h) => h.dayOfWeek === dow);
  return { day, time };
}

/**
 * "Checking in at <branch>": big and coloured so staff always know which branch the desk counts
 * for, with whether it's open now. Owners/admins can change it (remembered on this device);
 * branch-locked receptionists can't. Closures aren't known here: the member result shows those.
 */
export function BranchBanner({
  branches,
  branchId,
  locked,
  onChange,
  timeZone,
}: {
  branches: BranchListItem[];
  branchId: string | null;
  locked: boolean;
  onChange?: (branchId: string) => void;
  timeZone: string;
}) {
  const t = useTranslations('attendance.banner');
  const [picking, setPicking] = useState(false);
  const branch = branches.find((b) => b.id === branchId) ?? null;

  let opening: Opening | null = null;
  if (branch) {
    const { day, time } = todayAt(branch, timeZone);
    if (!day || !day.configured) opening = null;
    else if (day.isClosed || !day.opensAt || !day.closesAt)
      opening = { state: 'CLOSED', label: t('closedToday') };
    else {
      const overnight = day.closesAt <= day.opensAt;
      const open = overnight
        ? time >= day.opensAt || time < day.closesAt
        : time >= day.opensAt && time < day.closesAt;
      opening = open
        ? { state: 'OPEN', label: t('openUntil', { time: day.closesAt }) }
        : {
            state: 'OUTSIDE_HOURS',
            label:
              time < day.opensAt
                ? t('opensAt', { time: day.opensAt })
                : t('closedAt', { time: day.closesAt }),
          };
    }
  }

  const canChange = !locked && branches.length > 1 && !!onChange;

  return (
    <div className="relative isolate flex flex-wrap items-center gap-x-4 gap-y-2 overflow-hidden rounded-2xl bg-brand-900 px-5 py-4 text-white">
      <WaveBackdrop className="text-white" strength={1.2} />
      <WaveBackdrop side="left" className="text-pop-400" strength={0.5} />
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10">
        <MapPin className="size-5 text-pop-400" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-caption text-white/70">{t('checkingInAt')}</p>
        <p className="truncate text-h3">{branch?.name ?? t('chooseBranch')}</p>
      </div>
      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        {opening ? (
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-caption font-bold',
              opening.state === 'OPEN'
                ? 'bg-success-soft text-success-soft-foreground'
                : 'bg-warning-soft text-warning-soft-foreground',
              opening.state === 'CLOSED' && 'bg-destructive-soft text-destructive-soft-foreground',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'size-2 rounded-full',
                opening.state === 'OPEN'
                  ? 'bg-success'
                  : opening.state === 'CLOSED'
                    ? 'bg-destructive'
                    : 'bg-warning',
              )}
            />
            {opening.state === 'OPEN' ? t('open') : t('closed')} · {opening.label}
          </span>
        ) : branch ? (
          <span className="text-caption text-white/70">{t('noHours')}</span>
        ) : null}
        {canChange ? (
          <Popover open={picking} onOpenChange={setPicking}>
            <PopoverTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                className="border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
              >
                {t('change')}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64 p-1">
              <p className="px-2 py-1.5 text-caption text-muted-foreground">{t('pickHint')}</p>
              {branches.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    onChange(b.id);
                    setPicking(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-body hover:bg-muted"
                >
                  <span className="flex-1 truncate">{b.name}</span>
                  {b.id === branchId ? <Check className="size-4 text-success" /> : null}
                </button>
              ))}
            </PopoverContent>
          </Popover>
        ) : null}
      </div>
    </div>
  );
}
