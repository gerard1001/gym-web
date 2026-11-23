'use client';

import { ArrowRight, ChevronRight, Crosshair, Maximize2 } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import { PlacesMap } from '@/components/map';
import { Button } from '@/components/ui/button';
import { usePublicAreas, usePublicGyms } from '@/features/public/queries';
import { useVisitorLocation } from '@/hooks/use-visitor-location';
import { formatMoney, initials } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { PublicGymListItem } from '@/shared';

import { useLocateMe } from '../../_components/location-button';
import { GymLogo, PickedGym, pinPrice, PlaceLine, usePinSubtitle } from '../../_components/gym-bits';
import { OpenStatus } from '../../_components/open-status';

const RADIUS_KM = 10;
/** Phones show this many gyms under the map, then a link to the full list. */
const PHONE_LIMIT = 5;
type Filter = 'open' | 'under30' | 'dayPass';

/**
 * The home page's working part: gyms and a map. With the visitor's location, the closest ones
 * (within 10 km) around them; without it, the directory's first gyms and a line inviting them to
 * share it. Nothing covers the map until a gym is picked. Large screens: list beside the map, the
 * picked gym in a small card on the map. Phones: the map first, then the picked gym and a short
 * list (the full list is one tap away).
 */
export function NearbyExplorer({
  initial,
  cities,
}: {
  /** First gyms from the server (no location), so the panel isn't empty on first paint. */
  initial: PublicGymListItem[];
  cities: { city: string; gyms: number }[];
}) {
  const t = useTranslations('site.landing.nearby');
  const { location, near } = useVisitorLocation();
  const { locate, locating, failed, status } = useLocateMe();
  const tl = useTranslations('site.location');
  const gyms = usePublicGyms(near ? { near, radiusKm: RADIUS_KM, pageSize: 24 } : { pageSize: 24 });
  const areas = usePublicAreas({ near });
  const [tab, setTab] = useState<'gyms' | 'areas'>('gyms');
  const [filters, setFilters] = useState<Filter[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const pickedCard = useRef<HTMLDivElement>(null);

  /** From the list on phones the card opens above, under the map: bring it into view. */
  const pickFromList = (slug: string) => {
    setPicked(slug);
    if (!window.matchMedia('(max-width: 1023px)').matches) return;
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // after the card has rendered
    requestAnimationFrame(() =>
      pickedCard.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'center' }),
    );
  };

  const all = gyms.data?.items ?? (near ? [] : initial);
  const list = all.filter(
    (g) =>
      (!filters.includes('open') || g.openNow === true) &&
      (!filters.includes('under30') || (g.cheapestMonthly ?? Infinity) < 30000) &&
      (!filters.includes('dayPass') || g.cheapestDayPass !== null),
  );
  const selected = list.find((g) => g.slug === picked) ?? null;
  const toggle = (f: Filter) => setFilters((fs) => (fs.includes(f) ? fs.filter((x) => x !== f) : [...fs, f]));
  const total = gyms.data?.total ?? list.length;

  const pinSub = usePinSubtitle();
  const places = list
    .filter((g) => g.latitude !== null && g.longitude !== null)
    .map((g) => ({
      id: g.slug,
      latitude: g.latitude!,
      longitude: g.longitude!,
      title: g.name,
      label: pinPrice(g) ?? initials(g.name),
      subtitle: pinSub(g),
      muted: g.openNow === false,
    }));

  return (
    <div className="overflow-hidden rounded-3xl border bg-card shadow-sm">
      {/* count + filters: one scrollable line on phones */}
      <div className="flex items-center gap-2 border-b px-4 py-3">
        <p className="shrink-0 text-sm">
          <b className="tabular-nums">{t('count', { count: total })}</b>{' '}
          <span className="text-muted-foreground max-sm:hidden">
            {location
              ? location.label
                ? t('withinKmOf', { km: RADIUS_KM, place: location.label })
                : t('withinKm', { km: RADIUS_KM })
              : t('onGymPin')}
          </span>
        </p>
        <div className="-my-1 flex min-w-0 flex-1 [scrollbar-width:none] gap-2 overflow-x-auto [mask-image:linear-gradient(90deg,#000_85%,transparent)] py-1 sm:ml-2 sm:[mask-image:none]">
          {(['open', 'under30', 'dayPass'] as const).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filters.includes(f)}
              onClick={() => toggle(f)}
              className={cn(
                'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-caption font-medium whitespace-nowrap transition-colors hover:border-foreground/40',
                filters.includes(f) &&
                  'border-foreground bg-foreground text-background hover:border-foreground',
              )}
            >
              {f === 'open' ? <span aria-hidden className="size-1.5 rounded-full bg-success" /> : null}
              {t(`filters.${f}`)}
            </button>
          ))}
        </div>
        <Link
          href="/gyms"
          className="shrink-0 items-center gap-1 text-caption font-semibold text-link hover:underline max-sm:hidden sm:inline-flex"
        >
          {t('browseAll')} <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>

      <div className="flex flex-col lg:grid lg:grid-cols-[24rem_minmax(0,1fr)] xl:grid-cols-[26rem_minmax(0,1fr)]">
        {/* the map: first on phones, on the right on large screens */}
        <div className="relative h-[17rem] sm:h-[22rem] lg:order-2 lg:h-[38rem]">
          <PlacesMap
            places={places}
            me={location ? { latitude: location.lat, longitude: location.lng } : null}
            radiusKm={location ? 5 : null}
            selectedId={picked}
            onSelect={setPicked}
            label={t('mapLabel')}
            className="h-full rounded-none ring-0"
          />
          <Button
            asChild
            variant="outline"
            size="sm"
            className="absolute top-3 right-3 z-10 bg-card shadow-md max-sm:hidden"
          >
            <Link href="/map">
              <Maximize2 data-icon="inline-start" /> {t('fullMap')}
            </Link>
          </Button>
          {/* phones: the same, as a round icon button that matches the map's own controls */}
          <Link
            href="/map"
            aria-label={t('fullMap')}
            className="absolute top-3 right-3 z-10 grid size-10 place-items-center rounded-full border bg-card text-foreground shadow-md sm:hidden"
          >
            <Maximize2 className="size-4" aria-hidden />
          </Link>
          {selected ? (
            <div className="absolute bottom-4 left-4 z-10 w-72 max-lg:hidden">
              <PickedGym gym={selected} onClose={() => setPicked(null)} />
            </div>
          ) : null}
        </div>

        {/* phones: the picked gym right under the map, in the page flow */}
        {selected ? (
          <div ref={pickedCard} className="scroll-mt-20 border-b p-3 lg:hidden">
            <PickedGym gym={selected} onClose={() => setPicked(null)} flat />
          </div>
        ) : null}

        <div className="flex min-h-0 flex-col lg:order-1 lg:h-[38rem] lg:border-r">
          {!location ? (
            <div className="flex items-center gap-3 border-b bg-accent/50 px-4 py-3">
              <Crosshair className="size-4 shrink-0 text-link" aria-hidden />
              <p className="min-w-0 flex-1 text-caption" role={failed ? 'status' : undefined}>
                <b className="block text-sm">{t('promptTitle')}</b>
                {/* when the browser refused, say so here too (the toast fades; this stays) */}
                {failed ? (
                  <span className="text-destructive-soft-foreground">
                    {status === 'denied' ? tl('deniedShort') : tl('unavailableShort')}
                  </span>
                ) : (
                  <span className="text-muted-foreground max-sm:hidden">{t('promptShort')}</span>
                )}
              </p>
              <Button size="sm" onClick={() => void locate()} disabled={locating}>
                {locating ? t('locating') : failed ? t('tryAgain') : t('useLocation')}
              </Button>
            </div>
          ) : null}
          <div role="tablist" aria-label={t('tabsLabel')} className="flex gap-1 border-b p-2">
            {(['gyms', 'areas'] as const).map((k) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={tab === k}
                onClick={() => setTab(k)}
                className={cn(
                  'h-8 rounded-md px-3 text-caption font-semibold text-muted-foreground hover:text-foreground',
                  tab === k && 'bg-muted text-foreground',
                )}
              >
                {t(`tabs.${k}`)}
              </button>
            ))}
          </div>

          {tab === 'gyms' ? (
            <ol className="flex-1 overflow-y-auto">
              {list.length === 0 ? (
                <li className="p-6 text-center text-body text-muted-foreground">
                  {gyms.isPending ? t('loading') : t('empty')}
                </li>
              ) : null}
              {list.map((g, i) => (
                <li key={g.slug} className={cn(i >= PHONE_LIMIT && 'max-lg:hidden')}>
                  <button
                    type="button"
                    onClick={() => pickFromList(g.slug)}
                    aria-pressed={picked === g.slug}
                    className={cn(
                      'flex w-full items-center gap-3 border-b px-4 py-3 text-left transition-colors hover:bg-muted/50',
                      picked === g.slug && 'bg-accent/60 shadow-[inset_3px_0_0_var(--color-primary)]',
                    )}
                  >
                    <GymLogo gym={g} active={picked === g.slug} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{g.name}</span>
                      <span className="block truncate text-caption text-muted-foreground tabular-nums">
                        <PlaceLine gym={g} />
                      </span>
                      <OpenStatus status={g} />
                    </span>
                    {g.cheapestMonthly !== null || g.priceFrom !== null ? (
                      <span className="shrink-0 text-right">
                        <span className="block text-[0.6875rem] text-muted-foreground">{t('from')}</span>
                        <span className="block text-sm font-bold tabular-nums">
                          {formatMoney(g.cheapestMonthly ?? g.priceFrom!, g.currency)}
                        </span>
                        {g.cheapestMonthly !== null ? (
                          <span className="block text-[0.6875rem] text-muted-foreground">
                            {t('perMonth')}
                          </span>
                        ) : null}
                      </span>
                    ) : null}
                  </button>
                </li>
              ))}
              {list.length > PHONE_LIMIT || total > list.length ? (
                <li className="p-3 lg:hidden">
                  <Button asChild variant="outline" className="w-full">
                    <Link href="/gyms">
                      {t('seeAll', { count: total })} <ArrowRight data-icon="inline-end" />
                    </Link>
                  </Button>
                </li>
              ) : null}
            </ol>
          ) : (
            <div className="flex-1 overflow-y-auto">
              <p className="px-4 pt-3 pb-1 text-overline text-muted-foreground uppercase">
                {location ? t('areasNear') : t('areasAll')}
              </p>
              {(areas.data ?? []).slice(0, 10).map((a) => (
                <Link
                  key={`${a.name}-${a.city}`}
                  href={`/gyms?q=${encodeURIComponent(a.name)}` as Route}
                  className="flex items-center gap-3 border-b px-4 py-3 last:border-b-0 hover:bg-muted/50"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{a.name}</span>
                    <span className="block text-caption text-muted-foreground tabular-nums">
                      {a.distanceKm !== null
                        ? t('kmAway', { km: a.distanceKm })
                        : [a.district, a.city].filter(Boolean).join(', ')}
                    </span>
                  </span>
                  <span className="text-caption font-semibold tabular-nums">
                    {t('count', { count: a.gymCount })}
                  </span>
                  <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                </Link>
              ))}
              {cities.length > 1 ? (
                <>
                  <p className="px-4 pt-4 pb-2 text-overline text-muted-foreground uppercase">
                    {t('cities')}
                  </p>
                  <div className="flex flex-wrap gap-1.5 px-4 pb-4">
                    {cities.map((c) => (
                      <Link
                        key={c.city}
                        href={`/gyms?city=${encodeURIComponent(c.city)}` as Route}
                        className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-caption font-medium hover:border-foreground/40"
                      >
                        {c.city} <span className="text-muted-foreground tabular-nums">{c.gyms}</span>
                      </Link>
                    ))}
                  </div>
                </>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
