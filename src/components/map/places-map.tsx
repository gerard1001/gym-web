'use client';

import 'maplibre-gl/dist/maplibre-gl.css';

import { Layer, Map, type MapRef, Marker, NavigationControl, Popup, Source } from '@vis.gl/react-maplibre';
import { getVersion, LngLatBounds, setWorkerUrl } from 'maplibre-gl';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import { useEffect, useMemo, useRef, useState } from 'react';

import { DEFAULT_CENTER } from '@/features/geo/api';
import { cn } from '@/lib/utils';

import { MAP_STYLES } from './styles';

setWorkerUrl(`/vendor/maplibre-gl@${getVersion()}/maplibre-gl-worker.mjs`);

/** A walking route is dotted from this zoom (street level); below it, a solid line. */
const DOTS_FROM_ZOOM = 16;

/** 'auto' follows the light/dark theme; the others are what the full map's options offer. */
export type MapStyleKey = 'auto' | 'calm' | 'streets' | 'night';

export interface MapPlace {
  id: string;
  latitude: number;
  longitude: number;
  title: string;
  subtitle?: string | null;
  /** Shown as a link in the popup. */
  href?: string;
  /** A short label on the pin itself ("25k"); without it the pin is a slim marker. Zoomed far
   * out among many pins, labels shrink to dots. Hovering any pin shows `title` and `subtitle`. */
  label?: string;
  /** Drawn quieter (e.g. closed right now). */
  muted?: boolean;
}

export interface PlacesMapProps {
  places: MapPlace[];
  /** The visitor's position ("near me"), shown as a dot. */
  me?: { latitude: number; longitude: number } | null;
  className?: string;
  label?: string;
  linkLabel?: string;
  /** Controlled selection: the parent shows the details (no popup); the pin is highlighted. */
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** A dashed ring of this radius around `me`. */
  radiusKm?: number | null;
  /** Extra room when fitting the pins, e.g. where a card covers part of the map. */
  fitPadding?: Partial<Record<'top' | 'right' | 'bottom' | 'left', number>>;
  mapStyle?: MapStyleKey;
  /** A route to draw ([lng, lat] points); the map fits it. `dotted` (walking): dots once zoomed
   * in close, a solid line further out, where dots crowd along the bends. */
  route?: { line: [number, number][]; dotted?: boolean } | null;
  /** Fly to this point when `key` changes ("centre on me"). */
  focus?: { latitude: number; longitude: number; key: number } | null;
}

/** Padding that never eats more than a third of the map (a docked card's room shrinks on phones). */
function fitWithin(p: Record<'top' | 'right' | 'bottom' | 'left', number>, el: HTMLElement) {
  const w = el.clientWidth / 3;
  const h = el.clientHeight / 3;
  return {
    top: Math.min(p.top, h),
    bottom: Math.min(p.bottom, h),
    left: Math.min(p.left, w),
    right: Math.min(p.right, w),
  };
}

/** A circle of `km` around a point, as a GeoJSON polygon (good enough at city scale). */
function circle(lat: number, lng: number, km: number) {
  const points: [number, number][] = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    points.push([
      lng + (km / (111.32 * Math.cos((lat * Math.PI) / 180))) * Math.cos(a),
      lat + (km / 110.574) * Math.sin(a),
    ]);
  }
  return {
    type: 'Feature' as const,
    properties: {},
    geometry: { type: 'Polygon' as const, coordinates: [points] },
  };
}

/**
 * Read-only map with a pin per place (gyms in the directory, a gym's branches). Fits all pins;
 * tapping one shows its name. Load it through `<PlacesMap>` from './index' (client-only, lazy).
 */
export default function PlacesMap({
  places,
  me,
  className,
  label = 'Map',
  linkLabel = 'Open',
  selectedId,
  onSelect,
  radiusKm,
  fitPadding,
  mapStyle = 'auto',
  route,
  focus,
}: PlacesMapProps) {
  const padding = { top: 48, right: 48, bottom: 48, left: 48, ...fitPadding };
  const mapRef = useRef<MapRef>(null);
  const { resolvedTheme: theme } = useTheme();
  const [open, setOpen] = useState<MapPlace | null>(null);
  // the map loads lazily, often after the pins: fits wait for it
  const [ready, setReady] = useState(false);
  // zoomed far out with many pins, price labels would pile up: show dots until people zoom in
  const [zoom, setZoom] = useState<number | null>(null);
  const dotsOnly = zoom !== null && zoom < 12 && places.length > 8;
  const key = places.map((p) => p.id).join(',') + (me ? `|${me.latitude},${me.longitude}` : '');
  const ring = useMemo(
    () => (me && radiusKm ? circle(me.latitude, me.longitude, radiusKm) : null),
    [me, radiusKm],
  );
  // the accent, read from the page so the ring follows the chosen colour
  // (the map only renders in the browser, so reading the page's CSS here is safe)
  const [accent] = useState(
    () => getComputedStyle(document.documentElement).getPropertyValue('--brand-600').trim() || '#1e5bb8',
  );

  // a pin picked elsewhere (the list beside the map) that is off screen: bring it into view
  useEffect(() => {
    const map = mapRef.current;
    const p = places.find((x) => x.id === selectedId);
    if (!map || !p) return;
    if (!map.getBounds().contains([p.longitude, p.latitude])) {
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      map.easeTo({ center: [p.longitude, p.latitude], duration: still ? 0 : 400 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the pick changes
  }, [selectedId]);

  // fit every pin (and the visitor) whenever the set changes
  useEffect(() => {
    const map = mapRef.current;
    const points = [...places, ...(me ? [me] : [])];
    if (!map || !ready || !points.length) return;
    if (points.length === 1) {
      map.flyTo({ center: [points[0]!.longitude, points[0]!.latitude], zoom: 14, duration: 0 });
      return;
    }
    const bounds = new LngLatBounds();
    for (const p of points) bounds.extend([p.longitude, p.latitude]);
    map.fitBounds(bounds, { padding: fitWithin(padding, map.getContainer()), maxZoom: 15, duration: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` captures places and me
  }, [key, ready]);

  // a route: show all of it (and where it starts)
  const routeKey = route
    ? `${route.line.length}:${route.line[0]?.join(',')}:${route.line.at(-1)?.join(',')}`
    : '';
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !route?.line.length) return;
    const bounds = new LngLatBounds();
    for (const [lng, lat] of route.line) bounds.extend([lng, lat]);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    map.fitBounds(bounds, {
      padding: fitWithin(padding, map.getContainer()),
      maxZoom: 16,
      duration: still ? 0 : 500,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `routeKey` captures the route
  }, [routeKey, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focus) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    map.flyTo({
      center: [focus.longitude, focus.latitude],
      zoom: Math.max(map.getZoom(), 14),
      duration: still ? 0 : 600,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when asked again
  }, [focus?.key]);

  const routeData = useMemo(
    () =>
      route?.line.length
        ? {
            type: 'Feature' as const,
            properties: {},
            geometry: { type: 'LineString' as const, coordinates: route.line },
          }
        : null,
    [route],
  );
  const styleUrl =
    mapStyle === 'calm'
      ? MAP_STYLES.calm
      : mapStyle === 'streets'
        ? MAP_STYLES.light
        : mapStyle === 'night' || theme === 'dark'
          ? MAP_STYLES.dark
          : MAP_STYLES.light;

  const first = places[0];
  return (
    // `isolate`: the raised pins (z-20 picked, z-30 hovered) stay inside the map, under cards and
    // buttons laid over it and under the page's sticky bars
    <div
      className={cn('relative isolate h-80 overflow-hidden rounded-2xl ring-1 ring-foreground/8', className)}
      role="region"
      aria-label={label}
    >
      <Map
        ref={mapRef}
        initialViewState={{
          latitude: first?.latitude ?? DEFAULT_CENTER.latitude,
          longitude: first?.longitude ?? DEFAULT_CENTER.longitude,
          zoom: first ? 13 : 11,
        }}
        onLoad={() => {
          // the credits stay one tap away (ⓘ) instead of covering the bottom of a small map
          mapRef.current
            ?.getContainer()
            .querySelector('.maplibregl-ctrl-attrib')
            ?.classList.remove('maplibregl-compact-show');
          setZoom(mapRef.current?.getZoom() ?? null);
          setReady(true);
        }}
        onZoomEnd={(e) => setZoom(e.viewState.zoom)}
        mapStyle={styleUrl}
        style={{ width: '100%', height: '100%' }}
        attributionControl={{ compact: true }}
      >
        <NavigationControl position="bottom-right" showCompass={false} />
        {routeData ? (
          <Source id="route" type="geojson" data={routeData}>
            <Layer
              id="route-casing"
              type="line"
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
              paint={{ 'line-color': '#ffffff', 'line-width': 9, 'line-opacity': 0.9 }}
            />
            <Layer
              id="route-line"
              type="line"
              // maxzoom is exclusive, so the dots take over exactly where this stops. Always a
              // number: maplibre keeps the old cap when given none (walk → car would lose the line)
              maxzoom={route?.dotted ? DOTS_FROM_ZOOM : 24}
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
              paint={{ 'line-color': accent, 'line-width': 5 }}
            />
            {route?.dotted ? (
              <Layer
                id="route-dots"
                type="line"
                minzoom={DOTS_FROM_ZOOM}
                layout={{ 'line-cap': 'round', 'line-join': 'round' }}
                paint={{ 'line-color': accent, 'line-width': 5, 'line-dasharray': [0.1, 1.8] }}
              />
            ) : null}
          </Source>
        ) : null}
        {ring ? (
          <Source id="radius" type="geojson" data={ring}>
            <Layer id="radius-fill" type="fill" paint={{ 'fill-color': accent, 'fill-opacity': 0.05 }} />
            <Layer
              id="radius-line"
              type="line"
              paint={{
                'line-color': accent,
                'line-width': 1.5,
                'line-dasharray': [3, 3],
                'line-opacity': 0.7,
              }}
            />
          </Source>
        ) : null}
        {me ? (
          <Marker latitude={me.latitude} longitude={me.longitude}>
            <span
              className="block size-4 rounded-full border-[3px] border-white bg-link shadow-md"
              aria-hidden
            />
          </Marker>
        ) : null}
        {places.map((p) => {
          const on = p.id === selectedId;
          return (
            <Marker
              key={p.id}
              latitude={p.latitude}
              longitude={p.longitude}
              anchor="bottom"
              // the hovered pin (and its name) above its neighbours
              className="hover:z-30 has-focus-visible:z-30"
              style={{ zIndex: on ? 20 : undefined }}
              onClick={(e) => {
                e.originalEvent.stopPropagation();
                if (onSelect) onSelect(p.id);
                else setOpen(p);
              }}
            >
              <button
                type="button"
                aria-label={[p.title, p.subtitle].filter(Boolean).join(', ')}
                aria-pressed={onSelect ? on : undefined}
                className="group relative flex flex-col items-center outline-none"
              >
                {p.label && (!dotsOnly || on) ? (
                  <span
                    className={cn(
                      'relative mb-1 inline-flex h-6 items-center rounded-full border bg-card px-2 text-[0.6875rem] font-bold whitespace-nowrap text-foreground tabular-nums shadow-sm transition-[transform,background-color] group-hover:scale-110 group-focus-visible:ring-3 group-focus-visible:ring-ring/50',
                      "after:absolute after:-bottom-[4px] after:left-1/2 after:size-1.5 after:-translate-x-1/2 after:rotate-45 after:border-r after:border-b after:bg-inherit after:content-['']",
                      p.muted && 'text-muted-foreground',
                      on && 'scale-110 border-foreground bg-foreground text-background',
                    )}
                  >
                    {p.label}
                  </span>
                ) : p.label ? (
                  <span
                    className={cn(
                      'mb-0.5 block size-3 rounded-full border-2 border-card bg-foreground shadow-sm transition-transform group-hover:scale-125',
                      p.muted && 'bg-muted-foreground',
                    )}
                  />
                ) : (
                  <PinMark on={on} />
                )}
                <span
                  aria-hidden
                  className="pointer-events-none absolute bottom-full left-1/2 mb-1.5 w-max max-w-56 -translate-x-1/2 translate-y-1 rounded-lg bg-foreground px-2.5 py-1.5 text-left text-background opacity-0 shadow-lg transition-[opacity,translate] group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
                >
                  <span className="block truncate text-xs font-semibold">{p.title}</span>
                  {p.subtitle ? (
                    <span className="block truncate text-[0.6875rem] text-background/75">{p.subtitle}</span>
                  ) : null}
                </span>
              </button>
            </Marker>
          );
        })}
        {open ? (
          <Popup
            latitude={open.latitude}
            longitude={open.longitude}
            anchor="bottom"
            offset={40}
            closeButton={false}
            onClose={() => setOpen(null)}
          >
            <div className="space-y-0.5 text-foreground">
              <p className="font-bold">{open.title}</p>
              {open.subtitle ? <p className="text-caption text-muted-foreground">{open.subtitle}</p> : null}
              {open.href ? (
                <Link
                  href={open.href as never}
                  className="text-caption font-semibold text-link hover:underline"
                >
                  {linkLabel} →
                </Link>
              ) : null}
            </div>
          </Popup>
        ) : null}
      </Map>
    </div>
  );
}

/** A slim map pin (a gym, a branch): ink with a light centre; the accent when picked. */
function PinMark({ on }: { on: boolean }) {
  return (
    <svg
      viewBox="0 0 20 26"
      aria-hidden
      className={cn(
        'h-[1.625rem] w-5 drop-shadow-sm transition-transform group-hover:scale-110',
        on && 'scale-110',
      )}
    >
      <path
        d="M10 25c-.35 0-.68-.17-.88-.46C5.9 20.03 1 14.98 1 10a9 9 0 0 1 18 0c0 4.98-4.9 10.03-8.12 14.54-.2.29-.53.46-.88.46Z"
        className={cn('stroke-card', on ? 'fill-primary' : 'fill-foreground')}
        strokeWidth="1.5"
      />
      <circle cx="10" cy="10" r="3.25" className="fill-card" />
    </svg>
  );
}
