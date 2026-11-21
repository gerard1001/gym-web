'use client';

import { List, LoaderCircle, LocateFixed, Map as MapIcon, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useCallback, useEffect, useState } from 'react';

import { type MapPlace, PlacesMap } from '@/components/map';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { usePublicGyms } from '@/features/public/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { cn } from '@/lib/utils';

import { GymCard } from '../../_components/gym-card';

const VIEWS = ['list', 'map'] as const;
const RADII = [5, 10, 25, 50, 100];
const NEAR_RE = /^-?\d{1,2}(\.\d+)?,-?\d{1,3}(\.\d+)?$/;

/** The gym directory: search, city, near me (browser location), list or map. State lives in the URL. */
export function GymDirectory({ cities }: { cities: string[] }) {
  const t = useTranslations('site.directory');
  const [params, setParams] = useQueryStates(
    {
      q: parseAsString.withDefault(''),
      city: parseAsString.withDefault(''),
      // "lat,lng", or "me" to ask the browser for the location on arrival
      near: parseAsString.withDefault(''),
      radius: parseAsInteger.withDefault(25),
      view: parseAsStringLiteral(VIEWS).withDefault('list'),
      page: parseAsInteger.withDefault(1),
    },
    { history: 'replace' },
  );
  const [text, setText] = useState(params.q);
  const q = useDebouncedValue(text, 300);
  const [locating, setLocating] = useState(params.near === 'me');
  const [geoError, setGeoError] = useState<string | null>(null);
  const near = NEAR_RE.test(params.near) ? params.near : undefined;
  const pageSize = 24;
  const { data, isPending, isFetching } = usePublicGyms({
    q: q || undefined,
    city: params.city || undefined,
    near,
    radiusKm: near ? params.radius : undefined,
    page: params.page,
    pageSize,
  });

  /** Asks the browser; state only changes in its callbacks. */
  const requestLocation = useCallback(() => {
    const fail = (message: string) => {
      setLocating(false);
      setGeoError(message);
      void setParams({ near: null });
    };
    if (!navigator.geolocation) {
      queueMicrotask(() => fail(t('geoUnsupported')));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const point = `${pos.coords.latitude.toFixed(5)},${pos.coords.longitude.toFixed(5)}`;
        void setParams({ near: point, city: null, page: null });
      },
      () => fail(t('geoDenied')),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 },
    );
  }, [setParams, t]);

  const locate = () => {
    setLocating(true);
    setGeoError(null);
    requestLocation();
  };

  // arriving from "Near me" links (?near=me): ask once (`locating` starts true for that case)
  useEffect(() => {
    if (params.near === 'me') requestLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on arrival
  }, []);

  const me = near ? { latitude: Number(near.split(',')[0]), longitude: Number(near.split(',')[1]) } : null;
  const places: MapPlace[] = (data?.items ?? [])
    .filter((g) => g.latitude !== null && g.longitude !== null)
    .map((g) => ({
      id: g.slug,
      latitude: g.latitude!,
      longitude: g.longitude!,
      title: g.name,
      subtitle: [g.district, g.city].filter(Boolean).join(', ') || null,
      href: `/gyms/${g.slug}`,
    }));
  const pages = data ? Math.max(1, Math.ceil(data.total / pageSize)) : 1;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <div className="space-y-2">
        <h1 className="text-h1">
          {near ? t('titleNear') : params.city ? t('titleCity', { city: params.city }) : t('title')}
        </h1>
        <p className="text-body text-muted-foreground">
          {data ? t('count', { count: data.total }) : t('loading')}
          {near ? ` · ${t('within', { km: params.radius })}` : ''}
        </p>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <InputGroup className="h-11 lg:max-w-sm">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              void setParams({ q: e.target.value || null, page: null });
            }}
            placeholder={t('search')}
            aria-label={t('search')}
          />
        </InputGroup>
        {near ? (
          <div className="flex items-center gap-2">
            <Select
              value={String(params.radius)}
              onValueChange={(v) =>
                void setParams({ radius: Number(v) === 25 ? null : Number(v), page: null })
              }
            >
              <SelectTrigger className="w-36" aria-label={t('radius')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RADII.map((r) => (
                  <SelectItem key={r} value={String(r)}>
                    {t('withinShort', { km: r })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="ghost" onClick={() => void setParams({ near: null, radius: null, page: null })}>
              <X data-icon="inline-start" /> {t('clearNear')}
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={locate} disabled={locating}>
              {locating ? (
                <LoaderCircle data-icon="inline-start" className="animate-spin" />
              ) : (
                <LocateFixed data-icon="inline-start" />
              )}
              {t('nearMe')}
            </Button>
            {cities.length ? (
              <Select
                value={params.city || 'all'}
                onValueChange={(v) => void setParams({ city: v === 'all' ? null : v, page: null })}
              >
                <SelectTrigger className="w-44" aria-label={t('city')}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('allCities')}</SelectItem>
                  {cities.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
          </div>
        )}
        <ToggleGroup
          type="single"
          variant="outline"
          className="lg:ml-auto"
          value={params.view}
          onValueChange={(v) => v && void setParams({ view: v === 'list' ? null : (v as 'map') })}
        >
          <ToggleGroupItem value="list" className="px-3" aria-label={t('list')}>
            <List /> {t('list')}
          </ToggleGroupItem>
          <ToggleGroupItem value="map" className="px-3" aria-label={t('map')}>
            <MapIcon /> {t('map')}
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      {geoError ? (
        <Alert variant="warning">
          <AlertDescription>{geoError}</AlertDescription>
        </Alert>
      ) : null}

      {isPending || !data ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : !data.items.length ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Search />
            </EmptyMedia>
            <EmptyTitle>{t('emptyTitle')}</EmptyTitle>
            <EmptyDescription>{near ? t('emptyNear') : t('emptyBody')}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : params.view === 'map' ? (
        <div className="space-y-2">
          <PlacesMap
            places={places}
            me={me}
            className="h-[60dvh]"
            label={t('map')}
            linkLabel={t('openGym')}
          />
          {places.length < data.items.length ? (
            <p className="text-caption text-muted-foreground">
              {t('noLocation', { count: data.items.length - places.length })}
            </p>
          ) : null}
        </div>
      ) : (
        <ul
          className={cn(
            'grid grid-cols-1 gap-4 transition-opacity sm:grid-cols-2 lg:grid-cols-3',
            isFetching && 'opacity-60',
          )}
        >
          {data.items.map((g) => (
            <li key={g.slug}>
              <GymCard gym={g} />
            </li>
          ))}
        </ul>
      )}

      {pages > 1 ? (
        <div className="flex items-center justify-center gap-2 text-caption">
          <Button
            variant="outline"
            size="sm"
            disabled={params.page <= 1}
            onClick={() => void setParams({ page: params.page - 1 })}
          >
            {t('previous')}
          </Button>
          <span className="text-muted-foreground">{t('page', { page: params.page, pages })}</span>
          <Button
            variant="outline"
            size="sm"
            disabled={params.page >= pages}
            onClick={() => void setParams({ page: params.page + 1 })}
          >
            {t('next')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
