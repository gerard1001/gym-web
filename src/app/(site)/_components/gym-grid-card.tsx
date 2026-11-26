import { Car, Footprints } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { formatMoney, initials } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { PublicGymListItem } from '@/shared';

import { OpenStatus, travel } from './open-status';

/**
 * A gym in a grid (home, the gym list): its photo on top (a dotted panel when it has none) with
 * the logo, distance and "closest" tag; then name, place, open status and the two prices people
 * compare (day pass, monthly). Server or client.
 */
export function GymGridCard({
  gym: g,
  closest = false,
  highlighted = false,
  inRow = false,
  onHover,
}: {
  gym: PublicGymListItem;
  closest?: boolean;
  /** Side by side on phones too (a swipe row): the top keeps one height, photo or not. */
  inRow?: boolean;
  highlighted?: boolean;
  /** Linked highlight (e.g. the distance strip); called with null on leave. */
  onHover?: (slug: string | null) => void;
}) {
  const t = useTranslations('site.card');
  const place = [...new Set([g.sector ?? g.district, g.city].filter(Boolean))].join(', ') || g.address;
  const trip = g.distanceKm !== null ? travel(g.distanceKm) : null;
  const dayPass = g.cheapestDayPass;
  const monthly = g.cheapestMonthly;
  // its cover, else its first gallery photo
  const cover = g.coverUrl;
  return (
    <Link
      href={`/gyms/${g.slug}`}
      onMouseEnter={onHover ? () => onHover(g.slug) : undefined}
      onMouseLeave={onHover ? () => onHover(null) : undefined}
      className={cn(
        'group flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-xs transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        highlighted && 'border-brand-500 ring-3 ring-brand-500/15',
      )}
    >
      {/* one height from sm up so cards in a row line up, photo or not; phones keep the
          dotted panel short in a list, full height in a swipe row */}
      <div
        className={cn(
          'relative sm:h-32',
          cover ? 'h-36 bg-muted' : 'dots transition-colors group-hover:dots-accent',
          !cover && (inRow ? 'h-36' : 'h-16'),
        )}
      >
        {cover ? (
          <span className="absolute inset-0 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element -- resized WebP from the API */}
            <img
              src={cover}
              alt=""
              loading="lazy"
              decoding="async"
              className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            />
            {/* a soft shade at the bottom so the logo and distance read on any photo */}
            <span
              aria-hidden
              className="absolute inset-0 bg-linear-to-t from-black/30 via-black/0 to-black/0"
            />
          </span>
        ) : null}
        {g.logoUrl ? (
          <Image
            src={g.logoUrl}
            alt=""
            width={48}
            height={48}
            className="absolute -bottom-5 left-4 size-12 rounded-xl object-cover ring-3 ring-card"
          />
        ) : (
          <span
            aria-hidden
            className="absolute -bottom-5 left-4 grid size-12 place-items-center rounded-xl bg-foreground font-heading text-sm font-extrabold text-background ring-3 ring-card transition-colors group-hover:bg-primary group-hover:text-primary-foreground"
          >
            {initials(g.name)}
          </span>
        )}
        {closest ? (
          <span className="absolute top-3 right-3 rounded-full bg-foreground px-2.5 py-1 text-[0.6875rem] font-semibold text-background">
            {t('closest')}
          </span>
        ) : null}
        {trip && g.distanceKm !== null ? (
          <span className="absolute bottom-2 left-[4.5rem] inline-flex items-center gap-1 rounded-full border bg-card px-2 py-0.5 text-[0.6875rem] font-semibold text-link tabular-nums">
            {trip.mode === 'walk' ? (
              <Footprints className="size-3" aria-hidden />
            ) : (
              <Car className="size-3" aria-hidden />
            )}
            {t('distance', { km: g.distanceKm })}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-3 px-4 pt-8 pb-4">
        <div className="min-w-0">
          <p className="truncate text-title">{g.name}</p>
          <p className="truncate text-caption text-muted-foreground tabular-nums">
            {[place, trip ? t(trip.mode === 'walk' ? 'walkMin' : 'rideMin', { min: trip.min }) : null]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <OpenStatus status={g} className="mt-1" />
        </div>
        {dayPass !== null || monthly !== null ? (
          <div className="mt-auto grid grid-cols-2 gap-2">
            <Price label={t('dayPass')} value={dayPass !== null ? formatMoney(dayPass, g.currency) : '—'} />
            <Price label={t('monthly')} value={monthly !== null ? formatMoney(monthly, g.currency) : '—'} />
          </div>
        ) : (
          <p className="mt-auto rounded-lg bg-muted/60 px-3 py-2 text-caption text-muted-foreground">
            {g.priceFrom !== null
              ? t('from', { price: formatMoney(g.priceFrom, g.currency) })
              : t('askPrices')}
          </p>
        )}
      </div>
    </Link>
  );
}

function Price({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border/70 bg-muted/40 px-3 py-2">
      <span className="block text-[0.6875rem] text-muted-foreground">{label}</span>
      <span className="block text-sm font-bold tabular-nums">{value}</span>
    </div>
  );
}
