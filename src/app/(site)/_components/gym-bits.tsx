'use client';

import { Car, Footprints, Navigation, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { formatMoney, initials } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { PublicGymListItem } from '@/shared';

import { OpenStatus, travel } from './open-status';

/* Shared by the home map panel and the gym list's map view. */

/** The monthly price in thousands for a map pin ("25k", "21.5k"); null when the gym hides prices. */
export const pinPrice = (g: PublicGymListItem) => {
  const v = g.cheapestMonthly ?? g.priceFrom;
  if (v === null) return null;
  if (v < 1000) return String(v);
  // one decimal while it matters ("21.5k"), none once it doesn't ("120k")
  const k = v >= 100_000 ? Math.round(v / 1000) : Math.round(v / 100) / 10;
  return `${k}k`;
};

/** What a gym's pin says under its name on hover: "RWF 21,500 / month · Kacyiru". */
export function usePinSubtitle() {
  const t = useTranslations('site.card');
  return (g: PublicGymListItem) =>
    [
      g.cheapestMonthly !== null
        ? t('perMonthPrice', { price: formatMoney(g.cheapestMonthly, g.currency) })
        : null,
      g.sector ?? g.district ?? g.city,
    ]
      .filter(Boolean)
      .join(' · ') || null;
}

export const directionsUrl = (g: PublicGymListItem) =>
  g.latitude !== null && g.longitude !== null
    ? `https://www.google.com/maps/dir/?api=1&destination=${g.latitude},${g.longitude}`
    : null;

export function PlaceLine({ gym: g }: { gym: PublicGymListItem }) {
  const t = useTranslations('site.landing.nearby');
  const area = g.sector ?? g.district ?? g.city;
  if (g.distanceKm === null) return <>{area}</>;
  const trip = travel(g.distanceKm);
  const Icon = trip.mode === 'walk' ? Footprints : Car;
  return (
    <>
      {[area, t('km', { km: g.distanceKm })].filter(Boolean).join(' · ')} ·{' '}
      <Icon className="-mt-0.5 inline size-3" aria-label={t(trip.mode === 'walk' ? 'onFoot' : 'byCar')} />{' '}
      {t('min', { min: trip.min })}
    </>
  );
}

export function GymLogo({ gym, active }: { gym: PublicGymListItem; active?: boolean }) {
  return gym.logoUrl ? (
    <Image
      src={gym.logoUrl}
      alt=""
      width={44}
      height={44}
      className="size-11 shrink-0 rounded-xl object-cover"
    />
  ) : (
    <span
      aria-hidden
      className={cn(
        'grid size-11 shrink-0 place-items-center rounded-xl bg-muted font-heading text-sm font-extrabold',
        active && 'bg-foreground text-background',
      )}
    >
      {initials(gym.name)}
    </span>
  );
}

/**
 * The gym the visitor picked: prices and the two next steps. Floats on the map on large
 * screens; `flat` sits in the page flow under the map on phones.
 */
export function PickedGym({
  gym: g,
  onClose,
  flat,
}: {
  gym: PublicGymListItem;
  onClose: () => void;
  flat?: boolean;
}) {
  const t = useTranslations('site.landing.nearby');
  const directions = directionsUrl(g);
  return (
    <div className={cn('rounded-2xl border bg-card p-4', flat ? 'shadow-none' : 'shadow-lg')}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{g.name}</p>
          <p className="truncate text-caption text-muted-foreground tabular-nums">
            <PlaceLine gym={g} />
          </p>
          <OpenStatus status={g} />
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('close')}
          className="-mt-1 -mr-1 grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </div>
      <dl className={cn('mt-3 text-sm', flat ? 'grid grid-cols-2 gap-2' : 'divide-y')}>
        <Price
          flat={flat}
          label={t('dayPass')}
          value={g.cheapestDayPass !== null ? formatMoney(g.cheapestDayPass, g.currency) : '—'}
        />
        <Price
          flat={flat}
          label={t('monthly')}
          value={g.cheapestMonthly !== null ? formatMoney(g.cheapestMonthly, g.currency) : '—'}
        />
      </dl>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {directions ? (
          <Button asChild variant="outline" size="sm" className="h-10 sm:h-8">
            <a href={directions} target="_blank" rel="noreferrer">
              <Navigation data-icon="inline-start" /> {t('directions')}
            </a>
          </Button>
        ) : null}
        <Button asChild variant="ink" size="sm" className={cn('h-10 sm:h-8', !directions && 'col-span-2')}>
          <Link href={`/gyms/${g.slug}`}>{t('viewGym')}</Link>
        </Button>
      </div>
    </div>
  );
}

function Price({ label, value, flat }: { label: string; value: string; flat?: boolean }) {
  return flat ? (
    <div className="rounded-lg bg-muted/50 px-3 py-2">
      <dt className="text-[0.6875rem] text-muted-foreground">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  ) : (
    <div className="flex justify-between py-1.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
