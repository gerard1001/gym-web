'use client';

import { format, parseISO } from 'date-fns';
import { useTranslations } from 'next-intl';

import { cn } from '@/lib/utils';
import { addDays } from '@/shared';

/** Monday = 0 … Sunday = 6 for a YYYY-MM-DD (calendar dates, no timezone shifts). */
export function weekdayIndex(date: string) {
  return (parseISO(date).getDay() + 6) % 7;
}

/** "2026-11" → first and last day of that month. */
export function monthRange(month: string) {
  const from = `${month}-01`;
  const next = format(parseISO(addDays(from, 32)), 'yyyy-MM');
  return { from, to: addDays(`${next}-01`, -1) };
}

export function shiftMonth(month: string, by: number) {
  const d = parseISO(`${month}-01`);
  d.setMonth(d.getMonth() + by);
  return format(d, 'yyyy-MM');
}

export function monthTitle(month: string) {
  return format(parseISO(`${month}-01`), 'MMMM yyyy');
}

const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

/**
 * A Monday-first month of day cells. Leading/trailing days of other months are empty spaces, so
 * each cell is exactly one day of `month`. `renderDay` draws the cell's content.
 */
export function MonthGrid({
  month,
  renderDay,
  className,
}: {
  month: string;
  renderDay: (date: string) => React.ReactNode;
  className?: string;
}) {
  const t = useTranslations('calendar.weekdays');
  const { from, to } = monthRange(month);
  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  const lead = weekdayIndex(from);
  return (
    <div className={cn('grid grid-cols-7 gap-1', className)}>
      {WEEKDAYS.map((w) => (
        <div
          key={w}
          className="pb-1 text-center text-caption font-semibold text-muted-foreground"
          aria-hidden
        >
          {t(w)}
        </div>
      ))}
      {Array.from({ length: lead }, (_, i) => (
        <div key={`lead-${i}`} />
      ))}
      {days.map((d) => (
        <div key={d} className="min-w-0">
          {renderDay(d)}
        </div>
      ))}
    </div>
  );
}
