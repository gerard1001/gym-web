import { Dumbbell, MapPin } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { formatMoney } from '@/lib/format';
import type { PublicGymListItem } from '@/shared';

/** A gym in the directory. Works in Server and Client Components. */
export function GymCard({ gym: g }: { gym: PublicGymListItem }) {
  const t = useTranslations('site.card');
  const place = [g.sector, g.district, g.city].filter(Boolean).join(', ') || g.address;
  return (
    <Link
      href={`/gyms/${g.slug}`}
      className="group flex h-full flex-col gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/8 transition-shadow hover:shadow-md"
    >
      <div className="flex items-start gap-3">
        {g.logoUrl ? (
          <Image
            src={g.logoUrl}
            alt=""
            width={56}
            height={56}
            className="size-14 shrink-0 rounded-xl object-cover ring-1 ring-foreground/8"
          />
        ) : (
          <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
            <Dumbbell className="size-6" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-title group-hover:text-link">{g.name}</p>
          {place ? (
            <p className="flex items-center gap-1 truncate text-caption text-muted-foreground">
              <MapPin className="size-3.5 shrink-0" /> {place}
            </p>
          ) : null}
        </div>
      </div>
      {g.tagline ? <p className="line-clamp-2 text-body text-muted-foreground">{g.tagline}</p> : null}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 text-caption font-semibold">
        <span>
          {g.priceFrom !== null
            ? t('from', { price: formatMoney(g.priceFrom, g.currency) })
            : t('plans', { count: g.planCount })}
        </span>
        {g.distanceKm !== null ? (
          <span className="rounded-full bg-accent px-2 py-0.5 text-accent-foreground tabular-nums">
            {t('distance', { km: g.distanceKm })}
          </span>
        ) : null}
      </div>
    </Link>
  );
}
