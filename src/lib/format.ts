import { format, parseISO } from 'date-fns';

import { formatMoney, formatPhone } from '@/shared';

export { formatMoney, formatPhone };

/** "RWF 30,000": amounts are integer minor units (RWF has none). */
export function formatRwf(amount: number) {
  return formatMoney(amount, 'RWF');
}

/** "13 Nov 2026" from a calendar date (YYYY-MM-DD) without any timezone shift. */
export function formatDate(date: string | null | undefined): string {
  if (!date) return '—';
  return format(parseISO(date.slice(0, 10)), 'd MMM yyyy');
}

/** "13 Nov 2026, 08:14": an instant shown in the gym's timezone (default Kigali). */
export function formatDateTime(
  instant: string | Date | null | undefined,
  timeZone = 'Africa/Kigali',
): string {
  if (!instant) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(instant));
}

/** "08:14": the time of an instant in the gym's timezone. */
export function formatTime(instant: string | Date | null | undefined, timeZone = 'Africa/Kigali'): string {
  if (!instant) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(instant));
}

/** "Wed 18 Nov": a calendar date (YYYY-MM-DD) as a short day heading. */
export function formatDayShort(date: string): string {
  return format(parseISO(date.slice(0, 10)), 'EEE d MMM');
}

export function daysLeftLabel(daysLeft: number | null): string {
  if (daysLeft === null) return '';
  if (daysLeft < 0) return `expired ${-daysLeft} day${daysLeft === -1 ? '' : 's'} ago`;
  if (daysLeft === 0) return 'ends today';
  if (daysLeft === 1) return 'ends tomorrow';
  return `${daysLeft} days left`;
}

/**
 * A wall-clock time in a timezone → ISO with that zone's offset at that moment, e.g.
 * ("2026-12-25T06:00", "Africa/Kigali") → "2026-12-25T06:00:00+02:00". For forms where staff
 * type local gym time (branch closures).
 */
export function zonedIso(localDateTime: string, timeZone: string): string {
  const [date, time = '00:00'] = localDateTime.split('T');
  const guess = new Date(`${date}T${time}:00Z`);
  const name = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
    .formatToParts(guess)
    .find((p) => p.type === 'timeZoneName')?.value; // "GMT+02:00" or "GMT"
  const offset = !name || name === 'GMT' ? '+00:00' : name.replace('GMT', '');
  return `${date}T${time.slice(0, 5)}:00${offset}`;
}

/** An ISO instant → "2026-12-25T06:00" in a timezone, for <input type="datetime-local">. */
export function toLocalInput(iso: string, timeZone: string): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(iso))
      .map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/** "Aline Uwase" → "AU" */
export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
}
