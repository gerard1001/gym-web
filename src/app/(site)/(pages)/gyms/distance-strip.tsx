'use client';

import { useTranslations } from 'next-intl';

import { cn } from '@/lib/utils';
import type { PublicGymListItem } from '@/shared';

import { travel } from '../../_components/open-status';

/** Square-root scale: the first few km get room; past 10 km everything sits in one end bucket. */
const pos = (km: number) => (km > 10 ? 97 : Math.sqrt(km / 10) * 90);
const TICKS = [0, 1, 2, 5, 10] as const;

/**
 * Where each gym sits from the visitor, on one line from "you" to "further". The walkable stretch
 * is shaded; a chosen radius draws a dashed edge. Hovering a dot highlights its card (and the
 * other way round, through `highlighted` / `onHover`); clicking one calls `onPick` (the list
 * scrolls to that card). Shown when the list is sorted by distance.
 */
export function DistanceStrip({
  gyms,
  radiusKm,
  highlighted,
  onHover,
  onPick,
  className,
}: {
  gyms: PublicGymListItem[];
  radiusKm: number | null;
  highlighted: string | null;
  onHover: (slug: string | null) => void;
  onPick?: (slug: string) => void;
  className?: string;
}) {
  const t = useTranslations('site.directory.strip');
  const placed = gyms.filter((g) => g.distanceKm !== null);
  if (placed.length < 2) return null;
  const first = placed[0]!;
  const within = (km: number) => placed.filter((g) => g.distanceKm! <= km).length;
  const trip = travel(first.distanceKm!);
  const tripText = t(trip.mode === 'walk' ? 'walk' : 'ride', { min: trip.min });

  // stack dots that would overlap
  const bins = new Map<number, number>();
  const dots = placed.map((g) => {
    const p = pos(g.distanceKm!);
    const key = Math.round(p / 2.5);
    const n = (bins.get(key) ?? 0) + 1;
    bins.set(key, n);
    return { g, p, n };
  });

  return (
    <div className={cn('rounded-2xl border bg-card px-5 pt-4 pb-3', className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
        <p className="text-sm font-semibold">
          {first.distanceKm! <= 5
            ? t('closest', { name: first.name, km: first.distanceKm!, trip: tripText })
            : t('closestFar', { km: first.distanceKm!, trip: tripText })}
        </p>
        <p className="text-caption text-muted-foreground tabular-nums">
          {t('summary', { walk: within(2), five: within(5), further: placed.length - within(5) })}
        </p>
      </div>
      <div className="relative mx-2 mt-3 h-24" role="img" aria-label={t('label')}>
        <span
          className="absolute bottom-6 left-0 h-[4.6rem] rounded-t-lg bg-accent/70"
          style={{ width: `${pos(2)}%` }}
        >
          <span className="absolute top-1.5 left-2 text-[0.6875rem] font-semibold text-link">
            {t('onFoot')}
          </span>
        </span>
        {radiusKm ? (
          <span
            className="pointer-events-none absolute bottom-6 left-0 h-[4.6rem] border-r-[1.5px] border-dashed border-primary"
            style={{ width: `${pos(radiusKm)}%` }}
          >
            <span className="absolute top-1.5 right-1.5 text-[0.6875rem] font-semibold whitespace-nowrap text-link">
              {t('within', { km: radiusKm })}
            </span>
          </span>
        ) : null}
        <span className="absolute inset-x-0 bottom-6 h-px bg-border" />
        {TICKS.map((km) => (
          <span
            key={km}
            className="absolute bottom-0 -translate-x-1/2 text-caption text-muted-foreground tabular-nums before:absolute before:bottom-5 before:left-1/2 before:h-1.5 before:w-px before:bg-border"
            style={{ left: `${pos(km)}%` }}
          >
            {km === 0 ? t('you') : t('km', { km })}
          </span>
        ))}
        <span
          className="absolute bottom-0 -translate-x-1/2 text-caption text-muted-foreground"
          style={{ left: '97%' }}
        >
          {t('further')}
        </span>
        {dots.map(({ g, p, n }) => {
          const on = highlighted === g.slug;
          return (
            <button
              key={g.slug}
              type="button"
              aria-label={t('dot', { name: g.name, km: g.distanceKm! })}
              onMouseEnter={() => onHover(g.slug)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(g.slug)}
              onBlur={() => onHover(null)}
              onClick={onPick ? () => onPick(g.slug) : undefined}
              className={cn(
                'group absolute size-3 -translate-x-1/2 rounded-full border-2 bg-card transition-[background-color,box-shadow] outline-none',
                g.distanceKm! <= 2 ? 'border-primary' : 'border-foreground',
                on && 'z-10 border-primary bg-primary ring-4 ring-primary/20',
              )}
              style={{ left: `${p}%`, bottom: `${19 + (n - 1) * 15}px` }}
            >
              <span
                className={cn(
                  'pointer-events-none absolute bottom-[calc(100%+0.5rem)] left-1/2 -translate-x-1/2 rounded-md bg-foreground px-2 py-1 text-xs font-medium whitespace-nowrap text-background opacity-0 transition-opacity',
                  on && 'opacity-100',
                )}
              >
                {g.name} · {t('km', { km: g.distanceKm! })}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
