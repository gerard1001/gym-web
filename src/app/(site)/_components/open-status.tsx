import { Clock } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { cn } from '@/lib/utils';
import type { PublicOpenStatus } from '@/shared';

/** Weekday name for `opensOn` (0 = Sunday), in English like the rest of the site. */
const weekday = (d: number) =>
  new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' }).format(
    new Date(Date.UTC(2024, 0, 7 + d)),
  );

/** "Open · until 22:00", "Opens tomorrow 06:00", … ; null when the gym set no hours. */
export function useOpenText(s: PublicOpenStatus) {
  const t = useTranslations('site.open');
  if (s.openNow === null) return null;
  if (s.openNow) return { open: true, text: s.closesAt ? t('until', { time: s.closesAt }) : t('allDay') };
  if (!s.opensAt) return { open: false, text: t('closed') };
  const text =
    s.opensOn === 'today' || s.opensOn === null
      ? t('opensAt', { time: s.opensAt })
      : s.opensOn === 'tomorrow'
        ? t('opensTomorrow', { time: s.opensAt })
        : t('opensOn', { day: weekday(s.opensOn), time: s.opensAt });
  return { open: false, text };
}

/** Open status as colour + icon + words (green dot when open, clock when closed). */
export function OpenStatus({ status, className }: { status: PublicOpenStatus; className?: string }) {
  const o = useOpenText(status);
  if (!o) return null;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-caption font-medium tabular-nums',
        o.open ? 'text-success-soft-foreground' : 'text-muted-foreground',
        className,
      )}
    >
      {o.open ? (
        <span aria-hidden className="size-1.5 rounded-full bg-success" />
      ) : (
        <Clock aria-hidden className="size-3" />
      )}
      {o.text}
    </span>
  );
}

/** Rough travel time from straight-line km: on foot up to 2 km, else by car or moto. */
export function travel(km: number) {
  return km <= 2
    ? { mode: 'walk' as const, min: Math.max(1, Math.round(km * 12.5)) }
    : { mode: 'ride' as const, min: Math.round(km * 2.5 + 3) };
}
