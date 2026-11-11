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

export function daysLeftLabel(daysLeft: number | null): string {
  if (daysLeft === null) return '';
  if (daysLeft < 0) return `expired ${-daysLeft} day${daysLeft === -1 ? '' : 's'} ago`;
  if (daysLeft === 0) return 'ends today';
  if (daysLeft === 1) return 'ends tomorrow';
  return `${daysLeft} days left`;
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
