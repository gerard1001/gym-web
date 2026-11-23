'use client';

import {
  ArrowLeft,
  ArrowUp,
  ArrowUpLeft,
  ArrowUpRight,
  Bike,
  Car,
  CarFront,
  Copy,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  Footprints,
  Layers,
  LocateFixed,
  Map as MapIcon,
  Maximize,
  MessageCircle,
  Navigation,
  Phone,
  RotateCw,
  Search,
  Share2,
  Undo2,
} from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { parseAsBoolean, parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { type MapPlace, type MapStyleKey, PlacesMap } from '@/components/map';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import type { RouteStep } from '@/features/directions/api';
import { useRoute } from '@/features/directions/queries';
import { usePublicGym, usePublicGyms } from '@/features/public/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useVisitorLocation } from '@/hooks/use-visitor-location';
import { formatMoney, formatPhone, initials } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { PublicGymListItem } from '@/shared';

import { GymLogo, PlaceLine, pinPrice, usePinSubtitle } from '../../_components/gym-bits';
import { HereDot, useLocateMe } from '../../_components/location-button';
import { OpenStatus } from '../../_components/open-status';

const RADII = [1, 2, 5, 10, 0] as const;
const STYLES = ['auto', 'calm', 'streets', 'night'] as const;
const MODES = ['walk', 'moto', 'car'] as const;
type Mode = (typeof MODES)[number];
/** Motos weave through traffic: a little quicker than a car on the same roads (an estimate). */
const MOTO_FACTOR = 0.75;
const MODE_ICON = { walk: Footprints, moto: Bike, car: Car } as const;

const kigaliTime = (ms: number) =>
  new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Kigali' }).format(
    new Date(ms),
  );

/**
 * The full map: every gym around the visitor, with options for how the map looks, and
 * directions to the one they pick (travel modes, the route drawn, turn by turn, or hand it to
 * Google Maps / Apple Maps / Waze). Large screens: panel beside the map. Phones: the map stays at
 * the top and the panel scrolls under it. The picked gym and the options live in the URL.
 */
export function FullMap() {
  const t = useTranslations('site.map');
  const [params, setParams] = useQueryStates(
    {
      gym: parseAsString,
      q: parseAsString.withDefault(''),
      radius: parseAsInteger.withDefault(5),
      open: parseAsBoolean.withDefault(false),
      under30: parseAsBoolean.withDefault(false),
      dayPass: parseAsBoolean.withDefault(false),
      style: parseAsStringLiteral(STYLES).withDefault('auto'),
      pins: parseAsStringLiteral(['price', 'name'] as const).withDefault('price'),
      ring: parseAsBoolean.withDefault(true),
      closed: parseAsBoolean.withDefault(true),
      mode: parseAsStringLiteral(MODES).withDefault('walk'),
    },
    { history: 'replace' },
  );
  const { location, near } = useVisitorLocation();
  const { locate, locating, failed, status } = useLocateMe();
  const [text, setText] = useState(params.q);
  const q = useDebouncedValue(text, 300);
  const [focus, setFocus] = useState<{ latitude: number; longitude: number; key: number } | null>(null);
  const mapBox = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);

  const gyms = usePublicGyms({
    q: q || undefined,
    near,
    radiusKm: near ? params.radius || 500 : undefined,
    pageSize: 48,
  });
  const list = (gyms.data?.items ?? []).filter(
    (g) =>
      (!params.open || g.openNow === true) &&
      (!params.under30 || (g.cheapestMonthly ?? Infinity) < 30000) &&
      (!params.dayPass || g.cheapestDayPass !== null),
  );
  const pinSub = usePinSubtitle();
  const places: MapPlace[] = list
    .filter((g) => g.latitude !== null && g.longitude !== null && (params.closed || g.openNow !== false))
    .map((g) => ({
      id: g.slug,
      latitude: g.latitude!,
      longitude: g.longitude!,
      title: g.name,
      label:
        params.pins === 'name' ? g.name.split(' ').slice(0, 2).join(' ') : (pinPrice(g) ?? initials(g.name)),
      subtitle: pinSub(g),
      muted: g.openNow === false,
    }));

  const pick = (slug: string | null) => {
    void setParams({ gym: slug });
    // phones: the panel starts right under the pinned map
    if (slug && window.matchMedia('(max-width: 1023px)').matches) {
      const top =
        (panel.current?.getBoundingClientRect().top ?? 0) + window.scrollY - window.innerHeight * 0.45 - 64;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  };

  // directions for the picked gym
  const picked = params.gym ? (list.find((g) => g.slug === params.gym) ?? null) : null;
  const detail = usePublicGym(params.gym);
  const dest =
    detail.data?.latitude != null && detail.data.longitude != null
      ? { latitude: detail.data.latitude, longitude: detail.data.longitude }
      : picked?.latitude != null && picked.longitude != null
        ? { latitude: picked.latitude, longitude: picked.longitude }
        : null;
  const from = location ? { latitude: location.lat, longitude: location.lng } : null;
  const foot = useRoute('foot', from, dest);
  const car = useRoute('car', from, dest);
  const active = params.mode === 'walk' ? foot : car;
  const routeLine = active.data ? { line: active.data.line, dotted: params.mode === 'walk' } : null;

  return (
    <div className="lg:grid lg:h-[calc(100dvh-4rem)] lg:grid-cols-[24rem_minmax(0,1fr)]">
      {/* the map: pinned at the top on phones, on the right on large screens */}
      <div
        ref={mapBox}
        className="relative z-10 h-[45dvh] bg-muted max-lg:sticky max-lg:top-16 lg:order-2 lg:h-full"
      >
        <PlacesMap
          places={places}
          me={from}
          radiusKm={from && params.ring && params.radius ? params.radius : null}
          selectedId={params.gym}
          onSelect={pick}
          mapStyle={params.style as MapStyleKey}
          route={params.gym ? routeLine : null}
          focus={focus}
          // room for the options button, the controls and the legend
          fitPadding={{ top: 72, right: 72, bottom: 64, left: 56 }}
          label={t('label')}
          className="h-full rounded-none ring-0"
        />

        <div className="absolute top-3 left-3 z-10 flex gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="h-9 bg-card shadow-md">
                <Layers data-icon="inline-start" /> {t('options.button')}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-72 space-y-4 p-4">
              <Choice
                label={t('options.style')}
                value={params.style}
                options={STYLES.map((s) => ({ value: s, label: t(`options.styles.${s}`) }))}
                onChange={(v) =>
                  void setParams({ style: v === 'auto' ? null : (v as (typeof STYLES)[number]) })
                }
              />
              <Choice
                label={t('options.pins')}
                value={params.pins}
                options={[
                  { value: 'price', label: t('options.pinPrice') },
                  { value: 'name', label: t('options.pinName') },
                ]}
                onChange={(v) => void setParams({ pins: v === 'price' ? null : 'name' })}
              />
              <div className="space-y-3 border-t pt-3 text-sm">
                <label className="flex items-center justify-between gap-3">
                  {t('options.ring')}
                  <Switch
                    checked={params.ring}
                    onCheckedChange={(v) => void setParams({ ring: v ? null : false })}
                  />
                </label>
                <label className="flex items-center justify-between gap-3">
                  {t('options.closed')}
                  <Switch
                    checked={params.closed}
                    onCheckedChange={(v) => void setParams({ closed: v ? null : false })}
                  />
                </label>
              </div>
            </PopoverContent>
          </Popover>
        </div>

        <div className="absolute top-3 right-3 z-10 flex flex-col overflow-hidden rounded-xl border bg-card shadow-md">
          <button
            type="button"
            aria-label={t('centreOnMe')}
            title={t('centreOnMe')}
            onClick={() => (from ? setFocus({ ...from, key: Date.now() }) : void locate())}
            className="grid size-10 place-items-center border-b text-link hover:bg-muted"
          >
            <LocateFixed className="size-[1.125rem]" />
          </button>
          <button
            type="button"
            aria-label={t('fullScreen')}
            title={t('fullScreen')}
            onClick={() =>
              document.fullscreenElement
                ? void document.exitFullscreen()
                : void mapBox.current?.requestFullscreen()
            }
            className="grid size-10 place-items-center hover:bg-muted"
          >
            <Maximize className="size-[1.125rem]" />
          </button>
        </div>

        <div className="absolute bottom-3 left-3 z-10 flex flex-wrap gap-x-4 gap-y-1 rounded-xl border bg-card/95 px-3.5 py-2 text-caption text-muted-foreground shadow-md max-md:hidden">
          <span className="inline-flex items-center gap-1.5">
            <HereDot className="size-3.5" /> {t('legend.you')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-4 rounded-full border bg-card" /> {t('legend.open')}
          </span>
          <span className="inline-flex items-center gap-1.5 opacity-70">
            <span className="h-2.5 w-4 rounded-full border bg-card" /> {t('legend.closed')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-4 rounded-full bg-foreground" /> {t('legend.selected')}
          </span>
          {params.gym ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 border-t-2 border-dashed border-primary" /> {t('legend.route')}
            </span>
          ) : null}
        </div>
      </div>

      {/* the panel: gyms, or directions to the picked one */}
      <aside
        ref={panel}
        className="relative min-h-[55dvh] bg-card lg:order-1 lg:min-h-0 lg:overflow-y-auto lg:border-r"
      >
        {params.gym ? (
          <Directions
            slug={params.gym}
            listItem={picked}
            mode={params.mode}
            onMode={(m) => void setParams({ mode: m === 'walk' ? null : m })}
            onBack={() => void setParams({ gym: null })}
            hasLocation={!!from}
            foot={foot}
            car={car}
            onLocate={() => void locate()}
            locating={locating}
          />
        ) : (
          <>
            <div className="space-y-3 border-b p-4">
              <label className="flex h-11 items-center gap-2 rounded-xl border px-3 focus-within:border-ring">
                <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <input
                  type="search"
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    void setParams({ q: e.target.value || null });
                  }}
                  placeholder={t('search')}
                  aria-label={t('search')}
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                />
              </label>
              {from ? (
                <div>
                  <p className="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    {t('distance')}
                  </p>
                  <div role="group" aria-label={t('distance')} className="flex rounded-lg border p-0.5">
                    {RADII.map((km) => (
                      <button
                        key={km}
                        type="button"
                        aria-pressed={params.radius === km}
                        onClick={() => void setParams({ radius: km === 5 ? null : km })}
                        className={cn(
                          'h-8 flex-1 rounded-md text-caption font-semibold text-muted-foreground hover:text-foreground',
                          params.radius === km && 'bg-foreground text-background hover:text-background',
                        )}
                      >
                        {km ? t('km', { km }) : t('any')}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 rounded-xl bg-accent/60 px-3 py-2.5">
                  <p className="min-w-0 flex-1 text-caption" role={failed ? 'status' : undefined}>
                    <b className="block text-sm">{t('promptTitle')}</b>
                    <span className={failed ? 'text-destructive-soft-foreground' : 'text-muted-foreground'}>
                      {failed ? (status === 'denied' ? t('denied') : t('unavailable')) : t('promptBody')}
                    </span>
                  </p>
                  <Button size="sm" onClick={() => void locate()} disabled={locating}>
                    {locating ? t('locating') : t('useLocation')}
                  </Button>
                </div>
              )}
              <div className="flex [scrollbar-width:none] gap-1.5 overflow-x-auto">
                {(['open', 'under30', 'dayPass'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={params[k]}
                    onClick={() => void setParams({ [k]: params[k] ? null : true })}
                    className={cn(
                      'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-caption font-medium whitespace-nowrap hover:border-foreground/40',
                      params[k] && 'border-foreground bg-foreground text-background hover:border-foreground',
                    )}
                  >
                    {k === 'open' ? <span aria-hidden className="size-1.5 rounded-full bg-success" /> : null}
                    {t(`quick.${k}`)}
                  </button>
                ))}
              </div>
            </div>
            <p className="border-b px-4 py-2.5 text-caption text-muted-foreground">
              {gyms.isPending
                ? t('loading')
                : from
                  ? params.radius
                    ? t('countWithin', { count: list.length, km: params.radius })
                    : t('countNear', { count: list.length })
                  : t('count', { count: list.length })}
            </p>
            {gyms.isPending ? (
              <div className="space-y-2 p-4">
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            ) : (
              <ol>
                {list.map((g) => (
                  <li key={g.slug}>
                    <button
                      type="button"
                      onClick={() => pick(g.slug)}
                      className="flex w-full items-center gap-3 border-b px-4 py-3 text-left transition-colors hover:bg-muted/50"
                    >
                      <GymLogo gym={g} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{g.name}</span>
                        <span className="block truncate text-caption text-muted-foreground tabular-nums">
                          <PlaceLine gym={g} />
                        </span>
                        <OpenStatus status={g} />
                      </span>
                      {g.cheapestMonthly !== null ? (
                        <span className="shrink-0 text-right">
                          <b className="block text-sm tabular-nums">
                            {formatMoney(g.cheapestMonthly, g.currency)}
                          </b>
                          <span className="text-[0.6875rem] text-muted-foreground">{t('perMonth')}</span>
                        </span>
                      ) : null}
                    </button>
                  </li>
                ))}
                {list.length === 0 ? (
                  <li className="p-6 text-center text-body text-muted-foreground">{t('empty')}</li>
                ) : null}
              </ol>
            )}
          </>
        )}
      </aside>
    </div>
  );
}

function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{label}</p>
      <div className="flex rounded-lg border p-0.5">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              'h-8 flex-1 rounded-md px-2 text-caption font-semibold text-muted-foreground hover:text-foreground',
              value === o.value && 'bg-foreground text-background hover:text-background',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

type RouteQuery = ReturnType<typeof useRoute>;

/** Directions to one gym: how to get there, the steps, and handing over to a navigation app. */
function Directions({
  slug,
  listItem,
  mode,
  onMode,
  onBack,
  hasLocation,
  foot,
  car,
  onLocate,
  locating,
}: {
  slug: string;
  listItem: PublicGymListItem | null;
  mode: Mode;
  onMode: (m: Mode) => void;
  onBack: () => void;
  hasLocation: boolean;
  foot: RouteQuery;
  car: RouteQuery;
  onLocate: () => void;
  locating: boolean;
}) {
  const t = useTranslations('site.map');
  const detail = usePublicGym(slug);
  const [allSteps, setAllSteps] = useState(false);
  // the clock for "arrive around": read once, then every half minute
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  const g = detail.data;
  const name = g?.name ?? listItem?.name ?? '';
  const address = g ? [g.address, g.sector, g.district, g.city].filter(Boolean).join(', ') : '';
  const lat = g?.latitude ?? listItem?.latitude ?? null;
  const lng = g?.longitude ?? listItem?.longitude ?? null;
  const route = mode === 'walk' ? foot : car;
  const seconds = (m: Mode) =>
    m === 'walk'
      ? foot.data?.duration
      : car.data
        ? car.data.duration * (m === 'moto' ? MOTO_FACTOR : 1)
        : undefined;
  const mins = (m: Mode) => {
    const s = seconds(m);
    return s === undefined ? null : Math.max(1, Math.round(s / 60));
  };
  const km = route.data ? Math.round(route.data.distance / 100) / 10 : null;
  const steps = (route.data?.steps ?? []).filter((s, i, all) => s.distance > 0 || i === all.length - 1);
  const shown = allSteps ? steps : steps.slice(0, 6);

  const links =
    lat !== null && lng !== null
      ? {
          google: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=${mode === 'walk' ? 'walking' : 'driving'}`,
          apple: `https://maps.apple.com/?daddr=${lat},${lng}&dirflg=${mode === 'walk' ? 'w' : 'd'}`,
          waze: `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`,
        }
      : null;

  const share = async () => {
    const url = `${window.location.origin}/gyms/${slug}`;
    try {
      if (navigator.share) await navigator.share({ title: name, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success(t('linkCopied'));
      }
    } catch {
      // the visitor closed the share sheet
    }
  };
  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(address || name);
      toast.success(t('addressCopied'));
    } catch {
      toast.error(t('copyFailed'));
    }
  };

  return (
    <div className="p-4">
      <button
        type="button"
        onClick={onBack}
        className="-ml-1.5 inline-flex h-8 items-center gap-1.5 rounded-lg px-1.5 text-caption font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> {t('back')}
      </button>

      <div className="mt-3 flex items-center gap-3">
        {listItem ? (
          <GymLogo gym={listItem} active />
        ) : (
          <span className="grid size-11 place-items-center rounded-xl bg-foreground font-heading text-sm font-extrabold text-background">
            {initials(name)}
          </span>
        )}
        <div className="min-w-0">
          <p className="font-heading text-h3 font-extrabold">{name}</p>
          {address ? <p className="truncate text-caption text-muted-foreground">{address}</p> : null}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-caption">
        {g?.branches[0] ? (
          <OpenStatus status={g.branches[0]} />
        ) : listItem ? (
          <OpenStatus status={listItem} />
        ) : null}
        {listItem?.cheapestMonthly != null ? (
          <span className="text-muted-foreground">
            {t('from', { price: formatMoney(listItem.cheapestMonthly, listItem.currency) })}
          </span>
        ) : null}
      </div>

      {lat === null || lng === null ? (
        <p className="mt-5 rounded-xl bg-muted/60 p-3 text-body text-muted-foreground">{t('noPin')}</p>
      ) : !hasLocation ? (
        <div className="mt-5 rounded-xl bg-accent/60 p-4">
          <p className="text-sm font-semibold">{t('needLocation')}</p>
          <p className="mt-1 text-caption text-muted-foreground">{t('needLocationBody')}</p>
          <Button className="mt-3 w-full" size="sm" onClick={onLocate} disabled={locating}>
            {locating ? t('locating') : t('useLocation')}
          </Button>
        </div>
      ) : (
        <>
          <p className="mt-5 mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {t('how')}
          </p>
          <div role="group" aria-label={t('how')} className="grid grid-cols-3 gap-2">
            {MODES.map((m) => {
              const Icon = MODE_ICON[m];
              const min = mins(m);
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mode === m}
                  onClick={() => onMode(m)}
                  className={cn(
                    'flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-caption text-muted-foreground transition-colors hover:border-foreground/40',
                    mode === m && 'border-primary bg-accent text-link ring-3 ring-primary/10',
                  )}
                >
                  <Icon className="size-[1.125rem]" aria-hidden />
                  <b className="text-sm text-foreground tabular-nums">
                    {min === null ? '…' : t('min', { min })}
                  </b>
                  {t(`modes.${m}`)}
                </button>
              );
            })}
          </div>

          {route.isError ? (
            <p className="mt-4 rounded-xl bg-muted/60 p-3 text-caption text-muted-foreground">
              {t('routeFailed')}
            </p>
          ) : route.data ? (
            <>
              <div className="mt-4 rounded-xl border bg-muted/30 px-3.5 py-3">
                <b className="text-sm tabular-nums">{t('summary', { min: mins(mode) ?? 0, km: km ?? 0 })}</b>
                <p className="text-caption text-muted-foreground tabular-nums">
                  {t('arrive', { time: kigaliTime(now + (seconds(mode) ?? 0) * 1000) })}
                  {mode === 'moto' ? ` · ${t('motoNote')}` : ''}
                </p>
              </div>
              <ol className="mt-2">
                {shown.map((s, i) => (
                  <li key={i} className="flex gap-3 border-b py-2.5 text-sm last:border-b-0">
                    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                      <StepIcon step={s} />
                    </span>
                    <span className="min-w-0 flex-1 leading-snug">
                      <StepText step={s} gym={name} />
                    </span>
                    {s.type !== 'arrive' ? (
                      <span className="shrink-0 text-caption text-muted-foreground tabular-nums">
                        {s.distance >= 1000
                          ? t('kmShort', { km: Math.round(s.distance / 100) / 10 })
                          : t('m', { m: Math.max(10, Math.round(s.distance / 10) * 10) })}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ol>
              {steps.length > shown.length || allSteps ? (
                <button
                  type="button"
                  onClick={() => setAllSteps((v) => !v)}
                  className="mt-1 text-caption font-semibold text-link hover:underline"
                >
                  {allSteps ? t('fewerSteps') : t('allSteps', { count: steps.length })}
                </button>
              ) : null}
            </>
          ) : (
            <div className="mt-4 space-y-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          )}
        </>
      )}

      {links ? (
        <>
          <Button asChild className="mt-5 h-11 w-full">
            <a href={links.google} target="_blank" rel="noreferrer">
              <Navigation data-icon="inline-start" /> {t('startGoogle')}
            </a>
          </Button>
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            <Action href={links.apple} label={t('apple')} icon={MapIcon} />
            <Action href={links.waze} label={t('waze')} icon={CarFront} />
            <Action onClick={() => void share()} label={t('share')} icon={Share2} />
            <Action onClick={() => void copyAddress()} label={t('copyAddress')} icon={Copy} />
          </div>
        </>
      ) : null}
      <div className="mt-2 grid grid-cols-2 gap-2">
        {g?.phone ? (
          <Button asChild variant="outline" className="h-10">
            <a href={`tel:${g.phone}`} aria-label={t('callGym', { phone: formatPhone(g.phone) })}>
              <Phone data-icon="inline-start" /> {t('call')}
            </a>
          </Button>
        ) : (
          <Button asChild variant="outline" className="h-10">
            <a href={`/gyms/${slug}`}>
              <MessageCircle data-icon="inline-start" /> {t('contact')}
            </a>
          </Button>
        )}
        <Button asChild variant="outline" className="h-10">
          <Link href={`/gyms/${slug}`}>{t('gymPage')}</Link>
        </Button>
      </div>
      <p className="mt-4 text-caption text-muted-foreground">{t('estimates')}</p>
    </div>
  );
}

function Action({
  href,
  onClick,
  label,
  icon: Icon,
}: {
  href?: string;
  onClick?: () => void;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  const cls =
    'flex flex-col items-center gap-1 rounded-xl border px-1 py-2 text-center text-[0.6875rem] font-medium text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground';
  const body = (
    <>
      <Icon className="size-4" aria-hidden />
      {label}
    </>
  );
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" className={cls}>
      {body}
    </a>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  );
}

function StepIcon({ step: s }: { step: RouteStep }) {
  const Icon =
    s.type === 'arrive'
      ? Flag
      : s.type === 'depart'
        ? ArrowUp
        : s.type === 'roundabout' || s.type === 'rotary' || s.type === 'exit roundabout'
          ? RotateCw
          : s.modifier === 'uturn'
            ? Undo2
            : s.modifier === 'left' || s.modifier === 'sharp left'
              ? CornerUpLeft
              : s.modifier === 'right' || s.modifier === 'sharp right'
                ? CornerUpRight
                : s.modifier === 'slight left'
                  ? ArrowUpLeft
                  : s.modifier === 'slight right'
                    ? ArrowUpRight
                    : ArrowUp;
  return <Icon className="size-3.5" aria-hidden />;
}

/** One step in words: "Turn left onto KN 3 Road", "At the roundabout, take exit 2", … */
function StepText({ step: s, gym }: { step: RouteStep; gym: string }) {
  const t = useTranslations('site.map.steps');
  const onto = s.name ? t('onto', { name: s.name }) : '';
  const turn = s.modifier ? t(`turns.${s.modifier.replace(' ', '_') as 'left'}`) : t('turns.straight');
  if (s.type === 'depart') return <>{s.name ? t('startOn', { name: s.name }) : t('start')}</>;
  if (s.type === 'arrive') return <>{t('arrive', { gym })}</>;
  if (s.type === 'roundabout' || s.type === 'rotary' || s.type === 'exit roundabout')
    return <>{s.exit ? t('roundaboutExit', { exit: s.exit, onto }) : t('roundabout', { onto })}</>;
  if (s.type === 'new name' || s.type === 'continue')
    return <>{s.name ? t('continueOnto', { name: s.name }) : t('continue')}</>;
  if (s.modifier === 'uturn') return <>{t('uturn', { onto })}</>;
  if (s.modifier === 'straight') return <>{s.name ? t('continueOnto', { name: s.name }) : t('continue')}</>;
  return <>{t('turn', { turn, onto })}</>;
}
