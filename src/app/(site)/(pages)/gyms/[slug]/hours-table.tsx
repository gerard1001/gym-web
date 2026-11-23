import { useTranslations } from 'next-intl';

import type { PublicBranch } from '@/shared';

/** Monday first, the way people read a week here (0 = Sunday in the data). */
const WEEK = [1, 2, 3, 4, 5, 6, 0] as const;
const dayName = (d: number) =>
  new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' }).format(
    new Date(Date.UTC(2024, 0, 7 + d)),
  );

/**
 * A branch's week as rows, with days that share hours grouped: "Mon – Fri  05:30–22:00",
 * "Sun  Closed". A day the gym left out is closed. Null when the gym set no hours.
 */
export function HoursTable({ hours }: { hours: PublicBranch['hours'] }) {
  const t = useTranslations('site.gym.hoursTable');
  if (!hours.length) return null;
  const text = (d: number) => {
    const h = hours.find((x) => x.dayOfWeek === d);
    if (!h || h.isClosed) return t('closed');
    if (!h.opensAt && !h.closesAt) return t('allDay');
    return `${h.opensAt ?? '00:00'}–${h.closesAt ?? '24:00'}`;
  };
  const rows: { from: number; to: number; text: string }[] = [];
  for (const d of WEEK) {
    const last = rows.at(-1);
    const value = text(d);
    if (last && last.text === value) last.to = d;
    else rows.push({ from: d, to: d, text: value });
  }
  return (
    <dl className="divide-y text-sm">
      {rows.map((r) => (
        <div key={r.from} className="flex justify-between gap-4 py-2">
          <dt className="text-muted-foreground">
            {r.from === r.to ? dayName(r.from) : `${dayName(r.from)} – ${dayName(r.to)}`}
          </dt>
          <dd className="font-medium tabular-nums">{r.text}</dd>
        </div>
      ))}
    </dl>
  );
}
