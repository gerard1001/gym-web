'use client';

import { format, parseISO } from 'date-fns';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { MonthGrid, monthTitle, shiftMonth } from '@/components/calendar/month-grid';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { TakenRange } from '@/shared';

/**
 * Pick the first day of a membership on a month calendar. Days the member already has a
 * membership for are greyed out (with the plan's name); the new membership's days are shaded
 * once the preview knows them. `allowTaken` (staff) still lets a covered day be picked: the sale
 * then asks whether to start after, replace or stack.
 */
export function StartDatePicker({
  value,
  onChange,
  taken,
  firstFreeDate,
  min,
  max,
  range,
  allowTaken = false,
}: {
  value: string | null;
  onChange: (date: string) => void;
  taken: TakenRange[];
  firstFreeDate?: string;
  min?: string;
  max?: string;
  /** The new membership's dates (from the preview). */
  range?: { start: string; end: string } | null;
  allowTaken?: boolean;
}) {
  const t = useTranslations('startPicker');
  const tc = useTranslations('calendar');
  const [month, setMonth] = useState(() =>
    format(parseISO(value ?? firstFreeDate ?? min ?? new Date().toISOString().slice(0, 10)), 'yyyy-MM'),
  );
  const takenOn = (d: string) => taken.find((r) => r.startDate <= d && d <= r.endDate);
  const canPrev = !min || shiftMonth(month, -1) >= min.slice(0, 7);
  const canNext = !max || shiftMonth(month, 1) <= max.slice(0, 7);

  const pick = (d: string) => {
    onChange(d);
    setMonth(d.slice(0, 7));
  };

  return (
    <div className="w-full max-w-sm space-y-3 rounded-xl border p-3">
      <div className="flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={tc('previous')}
          disabled={!canPrev}
          onClick={() => setMonth((m) => shiftMonth(m, -1))}
        >
          <ChevronLeft />
        </Button>
        <p className="font-semibold">{monthTitle(month)}</p>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={tc('next')}
          disabled={!canNext}
          onClick={() => setMonth((m) => shiftMonth(m, 1))}
        >
          <ChevronRight />
        </Button>
      </div>
      <MonthGrid
        month={month}
        renderDay={(d) => {
          const busy = takenOn(d);
          const outside = (!!min && d < min) || (!!max && d > max);
          const disabled = outside || (!!busy && !allowTaken);
          const selected = d === value;
          const inRange = !!range && range.start <= d && d <= range.end;
          return (
            <button
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              aria-label={busy ? `${formatDate(d)} · ${t('taken', { plan: busy.planName })}` : formatDate(d)}
              title={busy ? t('taken', { plan: busy.planName }) : undefined}
              onClick={() => pick(d)}
              className={cn(
                'grid h-9 w-full place-items-center rounded-lg text-sm tabular-nums transition-colors',
                'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                busy &&
                  'bg-muted [background-image:repeating-linear-gradient(135deg,transparent_0_4px,var(--color-border)_4px_5px)] text-muted-foreground line-through decoration-muted-foreground/50',
                !busy && inRange && 'bg-accent text-accent-foreground',
                !busy && !inRange && !disabled && 'hover:bg-accent',
                selected && 'bg-primary font-bold text-primary-foreground no-underline hover:bg-primary',
                outside && 'opacity-35',
                disabled ? 'cursor-not-allowed' : 'cursor-pointer',
              )}
            >
              {Number(d.slice(8))}
            </button>
          );
        }}
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-muted-foreground">
        {taken.length ? (
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm bg-muted [background-image:repeating-linear-gradient(135deg,transparent_0_2px,var(--color-border)_2px_3px)] ring-1 ring-border" />
            {t('legendTaken')}
          </span>
        ) : null}
        {range ? (
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm bg-accent ring-1 ring-border" />
            {t('legendNew')}
          </span>
        ) : null}
      </div>
      {taken.length ? (
        <ul className="space-y-0.5 text-caption text-muted-foreground">
          {taken.map((r) => (
            <li key={r.id}>
              {t('takenRange', {
                plan: r.planName,
                from: formatDate(r.startDate),
                to: formatDate(r.endDate),
              })}
            </li>
          ))}
        </ul>
      ) : null}
      {firstFreeDate && firstFreeDate !== value ? (
        <Button type="button" variant="outline" size="sm" onClick={() => pick(firstFreeDate)}>
          <Sparkles data-icon="inline-start" /> {t('firstFree', { date: formatDate(firstFreeDate) })}
        </Button>
      ) : null}
    </div>
  );
}
