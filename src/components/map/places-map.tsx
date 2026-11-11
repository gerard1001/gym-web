'use client';

import 'maplibre-gl/dist/maplibre-gl.css';

import { Map, type MapRef, Marker, NavigationControl, Popup } from '@vis.gl/react-maplibre';
import { getVersion, LngLatBounds, setWorkerUrl } from 'maplibre-gl';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import { useEffect, useRef, useState } from 'react';

import { DEFAULT_CENTER } from '@/features/geo/api';
import { cn } from '@/lib/utils';

setWorkerUrl(`/vendor/maplibre-gl@${getVersion()}/maplibre-gl-worker.mjs`);

const MAP_STYLES = {
  light: 'https://tiles.openfreemap.org/styles/liberty',
  dark: 'https://tiles.openfreemap.org/styles/dark',
} as const;

export interface MapPlace {
  id: string;
  latitude: number;
  longitude: number;
  title: string;
  subtitle?: string | null;
  /** Shown as a link in the popup. */
  href?: string;
}

export interface PlacesMapProps {
  places: MapPlace[];
  /** The visitor's position ("near me"), shown as a dot. */
  me?: { latitude: number; longitude: number } | null;
  className?: string;
  label?: string;
  linkLabel?: string;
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
}: PlacesMapProps) {
  const mapRef = useRef<MapRef>(null);
  const { resolvedTheme } = useTheme();
  const [open, setOpen] = useState<MapPlace | null>(null);
  const key = places.map((p) => p.id).join(',') + (me ? `|${me.latitude},${me.longitude}` : '');

  // fit every pin (and the visitor) whenever the set changes
  useEffect(() => {
    const map = mapRef.current;
    const points = [...places, ...(me ? [me] : [])];
    if (!map || !points.length) return;
    if (points.length === 1) {
      map.flyTo({ center: [points[0]!.longitude, points[0]!.latitude], zoom: 14, duration: 0 });
      return;
    }
    const bounds = new LngLatBounds();
    for (const p of points) bounds.extend([p.longitude, p.latitude]);
    map.fitBounds(bounds, { padding: 48, maxZoom: 15, duration: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` captures places and me
  }, [key]);

  const first = places[0];
  return (
    <div
      className={cn('relative h-80 overflow-hidden rounded-2xl ring-1 ring-foreground/8', className)}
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
          // run the fit once the map exists
          const map = mapRef.current;
          if (!map) return;
          const points = [...places, ...(me ? [me] : [])];
          if (points.length > 1) {
            const bounds = new LngLatBounds();
            for (const p of points) bounds.extend([p.longitude, p.latitude]);
            map.fitBounds(bounds, { padding: 48, maxZoom: 15, duration: 0 });
          }
        }}
        mapStyle={resolvedTheme === 'dark' ? MAP_STYLES.dark : MAP_STYLES.light}
        style={{ width: '100%', height: '100%' }}
        attributionControl={{ compact: true }}
        cooperativeGestures
      >
        <NavigationControl position="bottom-right" showCompass={false} />
        {me ? (
          <Marker latitude={me.latitude} longitude={me.longitude}>
            <span
              className="block size-4 rounded-full border-[3px] border-white bg-link shadow-md"
              aria-hidden
            />
          </Marker>
        ) : null}
        {places.map((p) => (
          <Marker
            key={p.id}
            latitude={p.latitude}
            longitude={p.longitude}
            anchor="bottom"
            onClick={(e) => {
              e.originalEvent.stopPropagation();
              setOpen(p);
            }}
          >
            <button
              type="button"
              aria-label={p.title}
              className="relative -mb-1 flex flex-col items-center drop-shadow-md"
            >
              <span className="grid size-8 place-items-center rounded-full border-[3px] border-brand-900 bg-pop-400">
                <span className="size-2 rounded-full bg-brand-900" />
              </span>
              <span className="-mt-1 h-2.5 w-1 rounded-b-full bg-brand-900" />
            </button>
          </Marker>
        ))}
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
