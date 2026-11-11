import { zonedIso } from '@/lib/format';

/**
 * "Paid on" is a day in the form. Today → omit (the backend uses now); an earlier day → noon gym
 * time that day (a future paidAt is refused).
 */
export function paidAtFor(day: string, today: string, timeZone: string): string | undefined {
  return !day || day >= today ? undefined : zonedIso(`${day}T12:00`, timeZone);
}
