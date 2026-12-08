'use client';

import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  LocateFixed,
  Map as MapIcon,
  Maximize2,
  Search,
  X,
} from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { parseAsBoolean, parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useEffect, useRef, useState } from 'react';

import { type MapPlace, PlacesMap } from '@/components/map';
import { Button } from '@/components/ui/button';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { usePublicAreas, usePublicGyms } from '@/features/public/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useScrollEdges } from '@/hooks/use-scroll-edges';
import { useVisitorLocation } from '@/hooks/use-visitor-location';
import { formatMoney, initials } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { PublicGymListItem } from '@/shared';

import { GymLogo, PickedGym, pinPrice, PlaceLine, usePinSubtitle } from '../../_components/gym-bits';
import { GymGridCard } from '../../_components/gym-grid-card';
import { useLocateMe, useNearPlace } from '../../_components/location-button';
import { OpenStatus } from '../../_components/open-status';
import { DistanceStrip } from './distance-strip';

const VIEWS = ['grid', 'list', 'map'] as const;
const SORTS = ['near', 'price', 'name'] as const;
const RADII = [0, 1, 2, 5, 10] as const;
const PAGE_SIZE = 24;

/**
 * The gym list. Location-first: with the visitor's location (or a place they picked) the gyms
 * are closest first, with a distance strip, a distance filter and areas sorted by distance; without
 * it, every gym by city. Grid, list or map; filters, sort and view live in the URL.
 */
export function GymDirectory({ cities }: { cities: { city: string; gyms: number }[] }) {
  const t = useTranslations('site.directory');
  const [params, setParams] = useQueryStates(
    {
      q: parseAsString.withDefault(''),
      city: parseAsString.withDefault(''),
      area: parseAsString.withDefault(''),
      // with a location: every gym in Rwanda instead of the ones around (incl. gyms not on the map yet)
      all: parseAsBoolean.withDefault(false),
      radius: parseAsInteger.withDefault(0),
      open: parseAsBoolean.withDefault(false),
      under30: parseAsBoolean.withDefault(false),
      dayPass: parseAsBoolean.withDefault(false),
      sort: parseAsStringLiteral(SORTS),
      view: parseAsStringLiteral(VIEWS).withDefault('grid'),
      page: parseAsInteger.withDefault(1),
      // links that ask for the visitor's location on arrival ("Gyms near me")
      near: parseAsString.withDefault(''),
    },
    { history: 'replace' },
  );
  const { location, near: nearPoint } = useVisitorLocation();
  // where the list is sorted from (none while showing all of Rwanda)
  const near = params.all ? undefined : nearPoint;
  const { locate, locating, failed, status } = useLocateMe();
  const nearPlace = useNearPlace();
  const areas = usePublicAreas({ near: nearPoint });
  const [text, setText] = useState(params.q);
  const q = useDebouncedValue(text, 300);
  const [hovered, setHovered] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const whereRow = useRef<HTMLDivElement>(null);
  const where = useScrollEdges(whereRow);
  // a gym picked on the distance strip: its card, scrolled to and lit for a moment
  const grid = useRef<HTMLUListElement>(null);
  const [jumped, setJumped] = useState<string | null>(null);
  const jumpTimer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(jumpTimer.current), []);
  const jumpTo = (slug: string) => {
    const card = grid.current?.querySelector<HTMLElement>(`[data-gym="${CSS.escape(slug)}"]`);
    if (!card) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    card.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
    // keyboard users carry on from the card
    card.querySelector('a')?.focus({ preventScroll: true });
    setJumped(slug);
    window.clearTimeout(jumpTimer.current);
    jumpTimer.current = window.setTimeout(() => setJumped(null), 2000);
  };

  // "Gyms near me" links: ask once on arrival, unless a location is already known
  const asked = useRef(false);
  useEffect(() => {
    if (params.near !== 'me' || asked.current) return;
    asked.current = true;
    if (!location) void locate();
    void setParams({ near: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on arrival
  }, []);

  const sort = params.sort ?? (near ? 'near' : 'name');
  const gyms = usePublicGyms({
    q: q || params.area || undefined,
    city: params.city || undefined,
    near,
    // "any distance" still sorts by distance: a radius wide enough for the whole country
    radiusKm: near ? params.radius || 500 : undefined,
    // with no distance limit, gyms not on the map yet still come (after the others, by name)
    includeUnlocated: near && !params.radius ? 'true' : undefined,
    page: params.page,
    pageSize: PAGE_SIZE,
  });
  const total = gyms.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const items = (gyms.data?.items ?? [])
    .filter(
      (g) =>
        (!params.open || g.openNow === true) &&
        (!params.under30 || (g.cheapestMonthly ?? Infinity) < 30000) &&
        (!params.dayPass || g.cheapestDayPass !== null),
    )
    .sort(
      sort === 'price'
        ? (a, b) =>
            (a.cheapestMonthly ?? a.priceFrom ?? Infinity) - (b.cheapestMonthly ?? b.priceFrom ?? Infinity)
        : sort === 'name'
          ? (a, b) => a.name.localeCompare(b.name)
          : () => 0,
    );
  const byDistance = !!near && sort === 'near';
  const quick = (['open', 'under30', 'dayPass'] as const).filter((k) => params[k]);
  const filtered = quick.length > 0 || !!params.area || !!params.city || params.radius > 0 || params.all;
  const clearFilters = () =>
    void setParams({
      open: null,
      under30: null,
      dayPass: null,
      area: null,
      city: null,
      all: null,
      radius: null,
      page: null,
    });

  const title = near
    ? location?.label
      ? t('titleNearPlace', { place: location.label })
      : t('titleNear')
    : params.city
      ? t('titleCity', { city: params.city })
      : t('titleAll');

  return (
    <div className="pb-16">
      {/* title band */}
      <section className="relative border-b">
        <div
          aria-hidden
          className="absolute inset-0 dots [mask-image:linear-gradient(90deg,#000,transparent_35%,transparent_65%,#000)]"
        />
        <div className="relative mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
          <nav aria-label={t('breadcrumb')} className="flex gap-2 text-caption text-muted-foreground">
            <Link href="/" className="hover:text-foreground">
              {t('home')}
            </Link>
            <span aria-hidden>/</span>
            <span className="text-foreground">{t('gyms')}</span>
          </nav>
          <div className="mt-3 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <h1 className="font-heading text-h1 font-extrabold sm:text-display">{title}</h1>
              {near ? (
                <p className="mt-2 text-body text-muted-foreground sm:text-lg">
                  {t.rich('subNear', {
                    place: nearPlace || t('you'),
                    count: total,
                    b: (c) => <b className="text-foreground">{c}</b>,
                  })}
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <p className="text-body text-muted-foreground sm:text-lg">
                    {t.rich('subAll', {
                      count: total,
                      cities: cities.length,
                      b: (c) => <b className="text-foreground">{c}</b>,
                    })}
                  </p>
                  <Button variant="outline" size="sm" onClick={() => void locate()} disabled={locating}>
                    <LocateFixed data-icon="inline-start" /> {locating ? t('locating') : t('closestFirst')}
                  </Button>
                </div>
              )}
              {failed ? (
                <p role="status" className="mt-2 text-caption text-destructive-soft-foreground">
                  {status === 'denied' ? t('deniedShort') : t('unavailableShort')}
                </p>
              ) : null}
            </div>
            <label className="flex h-12 w-full items-center gap-2.5 rounded-xl border bg-card px-3.5 shadow-xs focus-within:border-ring lg:max-w-sm">
              <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <input
                type="search"
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  void setParams({ q: e.target.value || null, page: null });
                }}
                placeholder={t('search')}
                aria-label={t('search')}
                className="min-w-0 flex-1 bg-transparent text-[0.9375rem] outline-none placeholder:text-muted-foreground"
              />
              {text ? (
                <button
                  type="button"
                  aria-label={t('clearSearch')}
                  onClick={() => {
                    setText('');
                    void setParams({ q: null, page: null });
                  }}
                  className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted"
                >
                  <X className="size-4" />
                </button>
              ) : null}
            </label>
          </div>

          {/* where: areas by distance (with a location) or cities */}
          {/* fades (and, from sm up, arrows) on the sides with more places hidden */}
          <div className="relative mt-6">
            <div
              ref={whereRow}
              role="tablist"
              aria-label={t('where')}
              className={cn(
                '-mx-4 flex [scrollbar-width:none] gap-6 overflow-x-auto px-4 sm:mx-0 sm:px-0',
                where.start && where.end
                  ? '[mask-image:linear-gradient(90deg,transparent,#000_4rem,#000_calc(100%-4rem),transparent)]'
                  : where.end
                    ? '[mask-image:linear-gradient(90deg,#000_calc(100%-4rem),transparent)]'
                    : where.start
                      ? '[mask-image:linear-gradient(90deg,transparent,#000_4rem)]'
                      : null,
              )}
            >
              <Tab
                on={!params.area && !params.city && !params.all}
                onClick={() => void setParams({ area: null, city: null, all: null, page: null })}
                label={location ? t('nearMe') : t('allRwanda')}
              />
              {location
                ? (areas.data ?? [])
                    .slice(0, 10)
                    .map((a) => (
                      <Tab
                        key={`${a.name}-${a.city}`}
                        on={params.area === a.name}
                        onClick={() => void setParams({ area: a.name, city: null, all: null, page: null })}
                        label={a.name}
                        note={a.distanceKm !== null ? t('km', { km: a.distanceKm }) : undefined}
                      />
                    ))
                    .concat(
                      <Tab
                        key="all"
                        on={params.all}
                        onClick={() =>
                          void setParams({ all: true, area: null, city: null, radius: null, page: null })
                        }
                        label={t('allRwanda')}
                      />,
                    )
                : cities.map((c) => (
                    <Tab
                      key={c.city}
                      on={params.city === c.city}
                      onClick={() => void setParams({ city: c.city, area: null, page: null })}
                      label={c.city}
                      note={String(c.gyms)}
                    />
                  ))}
            </div>
            {where.start ? (
              <ScrollArrow side="start" label={t('wherePrevious')} onClick={() => where.scroll(-1)} />
            ) : null}
            {where.end ? (
              <ScrollArrow side="end" label={t('whereMore')} onClick={() => where.scroll(1)} />
            ) : null}
          </div>
        </div>
      </section>

      {/* filters: one scrollable line on phones, sticks under the header */}
      <div className="sticky top-16 z-20 border-b bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl [scrollbar-width:none] items-center gap-2 overflow-x-auto [mask-image:linear-gradient(90deg,#000_calc(100%-2.5rem),transparent)] px-4 py-2.5 sm:[mask-image:none] sm:px-6">
          {near ? (
            <div
              role="group"
              aria-label={t('distance')}
              className="flex shrink-0 rounded-lg border bg-card p-0.5"
            >
              {RADII.map((km) => (
                <button
                  key={km}
                  type="button"
                  aria-pressed={params.radius === km}
                  onClick={() => void setParams({ radius: km || null, page: null })}
                  className={cn(
                    'h-8 rounded-md px-2.5 text-caption font-semibold whitespace-nowrap text-muted-foreground hover:text-foreground',
                    params.radius === km && 'bg-foreground text-background hover:text-background',
                  )}
                >
                  {km ? t('km', { km }) : t('anyDistance')}
                </button>
              ))}
            </div>
          ) : null}
          {(['open', 'under30', 'dayPass'] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={params[k]}
              onClick={() => void setParams({ [k]: params[k] ? null : true, page: null })}
              className={cn(
                'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border bg-card px-3.5 text-caption font-medium whitespace-nowrap transition-colors hover:border-foreground/40',
                params[k] && 'border-foreground bg-foreground text-background hover:border-foreground',
              )}
            >
              {k === 'open' ? <span aria-hidden className="size-1.5 rounded-full bg-success" /> : null}
              {t(`quick.${k}`)}
            </button>
          ))}
          {filtered ? (
            <button
              type="button"
              onClick={clearFilters}
              className="shrink-0 px-2 text-caption font-semibold text-link hover:underline"
            >
              {t('clear')}
            </button>
          ) : null}
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* results line: what the order is, sort, view */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-5">
          <p className="w-full text-caption text-muted-foreground sm:mr-auto sm:w-auto">
            {gyms.isPending
              ? t('loading')
              : byDistance
                ? t('captionNear', { count: items.length })
                : t('caption', { count: items.length })}
          </p>
          <select
            value={sort}
            onChange={(e) => void setParams({ sort: e.target.value as (typeof SORTS)[number] })}
            aria-label={t('sort')}
            className="h-9 max-w-44 rounded-lg border bg-card px-2.5 text-caption font-medium max-sm:mr-auto"
          >
            {near ? <option value="near">{t('sorts.near')}</option> : null}
            <option value="price">{t('sorts.price')}</option>
            <option value="name">{t('sorts.name')}</option>
          </select>
          <div role="group" aria-label={t('view')} className="flex rounded-lg border bg-card p-0.5">
            {VIEWS.map((v) => {
              const Icon = v === 'grid' ? LayoutGrid : v === 'list' ? List : MapIcon;
              return (
                <button
                  key={v}
                  type="button"
                  aria-pressed={params.view === v}
                  aria-label={t(`views.${v}`)}
                  onClick={() => void setParams({ view: v === 'grid' ? null : v })}
                  className={cn(
                    'inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-caption font-semibold text-muted-foreground hover:text-foreground',
                    params.view === v && 'bg-foreground text-background hover:text-background',
                  )}
                >
                  <Icon className="size-3.5" aria-hidden />
                  <span className="max-sm:hidden">{t(`views.${v}`)}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className={cn('mt-4 transition-opacity', gyms.isFetching && !gyms.isPending && 'opacity-60')}>
          {gyms.isPending ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }, (_, i) => (
                <Skeleton key={i} className="h-64 rounded-2xl" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <Empty className="rounded-2xl border border-dashed bg-card py-14">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Search />
                </EmptyMedia>
                <EmptyTitle>{t('emptyTitle')}</EmptyTitle>
                <EmptyDescription>{near ? t('emptyNear') : t('emptyBody')}</EmptyDescription>
              </EmptyHeader>
              {filtered ? (
                <Button variant="outline" onClick={clearFilters}>
                  {t('clearAll')}
                </Button>
              ) : null}
            </Empty>
          ) : params.view === 'map' ? (
            <MapView
              gyms={items}
              me={location ? { latitude: location.lat, longitude: location.lng } : null}
              radiusKm={location ? params.radius || null : null}
              picked={picked}
              onPick={setPicked}
            />
          ) : params.view === 'list' ? (
            <ListView gyms={items} />
          ) : (
            <>
              {byDistance ? (
                <DistanceStrip
                  gyms={items}
                  radiusKm={params.radius || null}
                  highlighted={hovered ?? jumped}
                  onHover={setHovered}
                  onPick={jumpTo}
                  className="mb-5 max-sm:hidden"
                />
              ) : null}
              <ul ref={grid} className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {items.map((g, i) => (
                  <li key={g.slug} data-gym={g.slug}>
                    <GymGridCard
                      gym={g}
                      closest={byDistance && i === 0}
                      highlighted={hovered === g.slug || jumped === g.slug}
                      onHover={byDistance ? setHovered : undefined}
                    />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {pages > 1 ? (
          <div className="mt-10 flex flex-col items-center gap-3">
            <p className="text-caption text-muted-foreground tabular-nums">
              {t('pageOf', { page: params.page, pages, total })}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={params.page <= 1}
                onClick={() => void setParams({ page: params.page - 1 })}
              >
                {t('previous')}
              </Button>
              <Button
                variant="outline"
                disabled={params.page >= pages}
                onClick={() => void setParams({ page: params.page + 1 })}
              >
                {byDistance ? t('further') : t('next')}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Tab({
  on,
  onClick,
  label,
  note,
}: {
  on: boolean;
  onClick: () => void;
  label: string;
  note?: string;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={on}
      onClick={onClick}
      className={cn(
        'inline-flex h-11 shrink-0 items-baseline gap-1.5 border-b-2 border-transparent text-[0.9375rem] font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground',
        on && 'border-foreground font-semibold text-foreground',
      )}
    >
      {label}
      {note ? <span className="text-xs font-medium text-muted-foreground tabular-nums">{note}</span> : null}
    </button>
  );
}

/** A round arrow over one end of a sideways row; phones swipe instead. */
function ScrollArrow({
  side,
  label,
  onClick,
}: {
  side: 'start' | 'end';
  label: string;
  onClick: () => void;
}) {
  const Icon = side === 'start' ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        'absolute top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full border bg-card text-foreground shadow-sm transition-colors hover:bg-muted max-sm:hidden',
        side === 'start' ? 'left-0' : 'right-0',
      )}
    >
      <Icon className="size-4" aria-hidden />
    </button>
  );
}

/** Rows to scan many gyms quickly: name and place, open now, day pass, monthly. */
function ListView({ gyms }: { gyms: PublicGymListItem[] }) {
  const t = useTranslations('site.directory');
  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <div className="grid grid-cols-[minmax(0,1fr)_7rem_7rem_1.5rem] gap-4 border-b bg-muted/40 px-4 py-2.5 text-xs font-semibold text-muted-foreground max-md:hidden">
        <span>{t('cols.gym')}</span>
        <span className="text-right">{t('cols.dayPass')}</span>
        <span className="text-right">{t('cols.monthly')}</span>
        <span />
      </div>
      <ul>
        {gyms.map((g) => (
          <li key={g.slug} className="border-b last:border-b-0">
            <Link
              href={`/gyms/${g.slug}`}
              className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3.5 transition-colors hover:bg-muted/40 md:grid-cols-[minmax(0,1fr)_7rem_7rem_1.5rem]"
            >
              <span className="flex min-w-0 items-center gap-3">
                <GymLogo gym={g} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold group-hover:text-link">{g.name}</span>
                  <span className="block truncate text-caption text-muted-foreground tabular-nums">
                    <PlaceLine gym={g} />
                  </span>
                  <OpenStatus status={g} />
                </span>
              </span>
              {/* phones: both prices stacked on the right */}
              <span className="text-right text-caption md:hidden">
                <Money label={t('cols.dayPass')} value={g.cheapestDayPass} currency={g.currency} />
                <Money label={t('cols.monthly')} value={g.cheapestMonthly} currency={g.currency} />
              </span>
              <b className="text-right text-sm tabular-nums max-md:hidden">
                {g.cheapestDayPass !== null ? formatMoney(g.cheapestDayPass, g.currency) : '—'}
              </b>
              <b className="text-right text-sm tabular-nums max-md:hidden">
                {g.cheapestMonthly !== null ? formatMoney(g.cheapestMonthly, g.currency) : '—'}
              </b>
              <span aria-hidden className="text-muted-foreground max-md:hidden">
                ›
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Money({ label, value, currency }: { label: string; value: number | null; currency: string }) {
  if (value === null) return null;
  return (
    <span className="block whitespace-nowrap">
      <span className="text-muted-foreground">{label} </span>
      <b className="tabular-nums">{formatMoney(value, currency)}</b>
    </span>
  );
}

/** Gyms beside a map (phones: map first, the picked gym under it, then the list). */
function MapView({
  gyms,
  me,
  radiusKm,
  picked,
  onPick,
}: {
  gyms: PublicGymListItem[];
  me: { latitude: number; longitude: number } | null;
  radiusKm: number | null;
  picked: string | null;
  onPick: (slug: string | null) => void;
}) {
  const t = useTranslations('site.directory');
  const selected = gyms.find((g) => g.slug === picked) ?? null;
  const card = useRef<HTMLDivElement>(null);
  const pinSub = usePinSubtitle();
  const places: MapPlace[] = gyms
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
  const pickFromList = (slug: string) => {
    onPick(slug);
    if (!window.matchMedia('(max-width: 1023px)').matches) return;
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() =>
      card.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'center' }),
    );
  };
  return (
    <div className="overflow-hidden rounded-2xl border bg-card lg:grid lg:grid-cols-[22rem_minmax(0,1fr)]">
      <div className="relative h-[22rem] lg:order-2 lg:h-[40rem]">
        <PlacesMap
          places={places}
          me={me}
          radiusKm={radiusKm}
          selectedId={picked}
          onSelect={onPick}
          label={t('views.map')}
          className="h-full rounded-none ring-0"
          fitPadding={selected ? { left: 320 } : undefined}
        />
        <Button
          asChild
          variant="outline"
          size="sm"
          className="absolute top-3 left-3 z-10 h-9 bg-card shadow-md"
        >
          <Link href={(selected ? `/map?gym=${selected.slug}` : '/map') as Route}>
            <Maximize2 data-icon="inline-start" /> {t('openFullMap')}
          </Link>
        </Button>
        {selected ? (
          <div className="absolute bottom-4 left-4 z-10 w-72 max-lg:hidden">
            <PickedGym gym={selected} onClose={() => onPick(null)} />
          </div>
        ) : null}
      </div>
      {selected ? (
        <div ref={card} className="scroll-mt-32 border-b p-3 lg:hidden">
          <PickedGym gym={selected} onClose={() => onPick(null)} flat />
        </div>
      ) : null}
      <ol className="lg:order-1 lg:h-[40rem] lg:overflow-y-auto lg:border-r">
        {gyms.map((g) => (
          <li key={g.slug}>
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
              </span>
              {g.cheapestMonthly !== null ? (
                <b className="shrink-0 text-sm tabular-nums">{formatMoney(g.cheapestMonthly, g.currency)}</b>
              ) : null}
            </button>
          </li>
        ))}
      </ol>
      {places.length < gyms.length ? (
        <p className="border-t px-4 py-2.5 text-caption text-muted-foreground lg:order-3 lg:col-span-2">
          {t('noLocation', { count: gyms.length - places.length })}
        </p>
      ) : null}
    </div>
  );
}
