import type { BranchHoursDay } from '@/shared';

/** One day of a weekly schedule. dayOfWeek: 0 = Sunday (the backend's numbering). */
export type DayHours = { dayOfWeek: number; isClosed: boolean; opensAt: string; closesAt: string };

/** How people read a week: Monday first. */
export const WEEK = [1, 2, 3, 4, 5, 6, 0] as const;
export const WEEKDAYS = [1, 2, 3, 4, 5] as const;

/** "Open 24 hours" is stored as 00:00–23:59 (closing must be after opening, same day). */
export const ALL_DAY = { opensAt: '00:00', closesAt: '23:59' } as const;
export const isAllDay = (d: Pick<DayHours, 'opensAt' | 'closesAt'>) =>
  d.opensAt === ALL_DAY.opensAt && d.closesAt === ALL_DAY.closesAt;

/** The branch's days, Monday first; days never set default to 06:00–21:00, Sunday closed. */
export function toDays(hours: BranchHoursDay[]): DayHours[] {
  return WEEK.map((dow) => {
    const h = hours.find((x) => x.dayOfWeek === dow);
    return {
      dayOfWeek: dow,
      isClosed: h?.configured ? h.isClosed : dow === 0,
      opensAt: h?.opensAt ?? '06:00',
      closesAt: h?.closesAt ?? '21:00',
    };
  });
}

export const isConfigured = (hours: BranchHoursDay[]) => hours.some((h) => h.configured);

const same = (a: DayHours, b: DayHours) =>
  a.isClosed === b.isClosed && (a.isClosed || (a.opensAt === b.opensAt && a.closesAt === b.closesAt));

/** Monday to Friday share the same hours, so the editor can show them as one row. */
export function weekdaysMatch(days: DayHours[]): boolean {
  const wd = days.filter((d) => (WEEKDAYS as readonly number[]).includes(d.dayOfWeek));
  return wd.every((d) => same(d, wd[0]!));
}

type SummaryLabels = { day: (dow: number) => string; closed: string; allDay: string };

/** Runs of days with the same hours, Monday first: [{ days: "Mon–Fri", hours: "05:30–22:00" }…]. */
export function summaryParts(
  days: DayHours[],
  labels: SummaryLabels,
): { days: string; hours: string; closed: boolean }[] {
  const parts: { days: string; hours: string; closed: boolean }[] = [];
  let i = 0;
  while (i < days.length) {
    let j = i;
    while (j + 1 < days.length && same(days[j + 1]!, days[i]!)) j++;
    const from = labels.day(days[i]!.dayOfWeek);
    const d = days[i]!;
    parts.push({
      days: j > i ? `${from}–${labels.day(days[j]!.dayOfWeek)}` : from,
      hours: d.isClosed ? labels.closed : isAllDay(d) ? labels.allDay : `${d.opensAt}–${d.closesAt}`,
      closed: d.isClosed,
    });
    i = j + 1;
  }
  return parts;
}

/** "Mon–Fri 05:30–22:00 · Sat 07:00–20:00 · Sun closed" (one line, for the public page). */
export function summarize(days: DayHours[], labels: SummaryLabels): string {
  return summaryParts(days, labels)
    .map((p) => `${p.days} ${p.hours}`)
    .join(' · ');
}

/** Times in the pickers: every 30 minutes, plus 23:59 (end of day). */
export const TIME_STEPS: string[] = [
  ...Array.from(
    { length: 48 },
    (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`,
  ),
  '23:59',
];

/** Day positions (in `days`) whose closing time isn't after the opening time. */
export function invalidDays(days: DayHours[]): number[] {
  return days.flatMap((d, i) => (!d.isClosed && d.closesAt <= d.opensAt ? [i] : []));
}
