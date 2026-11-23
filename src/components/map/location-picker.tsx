'use client';

import 'maplibre-gl/dist/maplibre-gl.css';

import {
  Map,
  type MapLayerMouseEvent,
  type MapRef,
  Marker,
  type MarkerDragEvent,
  NavigationControl,
} from '@vis.gl/react-maplibre';
import { Crosshair, LoaderCircle, MapPin, Search, X } from 'lucide-react';
import { getVersion, setWorkerUrl } from 'maplibre-gl';
import { useTheme } from 'next-themes';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group';
import { DEFAULT_CENTER } from '@/features/geo/api';
import { usePlaceSearch, useReverseGeocode } from '@/features/geo/queries';
import type { LatLng, Place } from '@/features/geo/types';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { cn } from '@/lib/utils';

// The worker is served from /public (see scripts/copy-maplibre-worker.mjs).
setWorkerUrl(`/vendor/maplibre-gl@${getVersion()}/maplibre-gl-worker.mjs`);

/** Free OpenStreetMap vector tiles from OpenFreeMap: no API key, no usage limits. */
const MAP_STYLES = {
  light: 'https://tiles.openfreemap.org/styles/liberty',
  dark: 'https://tiles.openfreemap.org/styles/dark',
} as const;

export interface LocationPickerProps {
  value: LatLng | null;
  onChange: (value: LatLng | null) => void;
  /** Called with the nearest named place after the pin moves; use it to prefill empty address fields. */
  onPlaceResolved?: (place: Place) => void;
  invalid?: boolean;
  className?: string;
  /** Accessible name for the map, e.g. "Branch location". */
  label?: string;
}

/**
 * Pick a point on a map: search an address, use the device location, tap the map or drag the
 * pin. Coordinates can also be pasted ("-1.9441, 30.0619", e.g. from Google Maps).
 * Load it through `<LocationPicker>` from './index' (client-only, lazy).
 */
export default function LocationPicker({
  value,
  onChange,
  onPlaceResolved,
  invalid,
  className,
  label = 'Location',
}: LocationPickerProps) {
  const mapRef = useRef<MapRef>(null);
  const { resolvedTheme } = useTheme();
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const place = useReverseGeocode(value);
  const resolved = place.data;
  const onResolvedRef = useRef(onPlaceResolved);
  useEffect(() => {
    onResolvedRef.current = onPlaceResolved;
  });
  useEffect(() => {
    if (resolved) onResolvedRef.current?.(resolved);
  }, [resolved]);

  // a pin set from outside after the map was made (the form's data arriving, another branch
  // opened in the same sheet): bring it into view instead of leaving it off-screen
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !value) return;
    if (!map.getBounds().contains([value.longitude, value.latitude])) {
      map.jumpTo({ center: [value.longitude, value.latitude], zoom: Math.max(map.getZoom(), 15) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the point itself moves
  }, [value?.latitude, value?.longitude]);

  const select = (point: LatLng, zoom?: number) => {
    const rounded = { latitude: round(point.latitude), longitude: round(point.longitude) };
    onChange(rounded);
    mapRef.current?.flyTo({
      center: [rounded.longitude, rounded.latitude],
      zoom: Math.max(zoom ?? 0, mapRef.current.getZoom()),
      duration: 800,
    });
  };

  const locate = () => {
    if (!navigator.geolocation) return setGeoError('This device can’t share its location.');
    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        select({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }, 17);
      },
      () => {
        setLocating(false);
        setGeoError('Location permission was denied. Search for the address instead.');
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  return (
    <div className={cn('space-y-2', className)}>
      <div
        className={cn(
          'relative h-80 overflow-hidden rounded-xl border bg-muted sm:h-96',
          invalid && 'border-destructive ring-3 ring-destructive/20',
        )}
      >
        <Map
          ref={mapRef}
          initialViewState={{
            latitude: value?.latitude ?? DEFAULT_CENTER.latitude,
            longitude: value?.longitude ?? DEFAULT_CENTER.longitude,
            zoom: value ? 16 : 12,
          }}
          mapStyle={resolvedTheme === 'dark' ? MAP_STYLES.dark : MAP_STYLES.light}
          onClick={(e: MapLayerMouseEvent) => select({ latitude: e.lngLat.lat, longitude: e.lngLat.lng })}
          cursor="crosshair"
          attributionControl={{ compact: true }}
          aria-label={label}
          style={{ width: '100%', height: '100%' }}
        >
          <NavigationControl position="bottom-right" showCompass={false} />
          {value ? (
            <Marker
              latitude={value.latitude}
              longitude={value.longitude}
              anchor="bottom"
              draggable
              onDragEnd={(e: MarkerDragEvent) => select({ latitude: e.lngLat.lat, longitude: e.lngLat.lng })}
            >
              <Pin />
            </Marker>
          ) : null}
        </Map>

        <div className="absolute inset-x-3 top-3 flex gap-2">
          <PlaceSearch onPick={(p) => select(p, 17)} />
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="shrink-0 shadow-md"
            onClick={locate}
            disabled={locating}
            aria-label="Use my current location"
          >
            {locating ? <LoaderCircle className="animate-spin" /> : <Crosshair />}
          </Button>
        </div>

        {!value ? (
          <p className="pointer-events-none absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full bg-card/95 px-3 py-1.5 text-caption font-semibold shadow-md">
            Tap the map to drop a pin
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 text-caption">
        {value ? (
          <div className="min-w-0 space-y-0.5">
            <p className="flex items-center gap-1.5 font-semibold">
              <MapPin className="size-3.5 shrink-0 text-link" />
              <span className="truncate">
                {place.isFetching && !place.data
                  ? 'Finding address…'
                  : (place.data?.name ?? 'Pinned location')}
              </span>
            </p>
            <p className="text-muted-foreground tabular-nums">
              {place.data?.detail ? `${place.data.detail} · ` : ''}
              {value.latitude.toFixed(5)}, {value.longitude.toFixed(5)}
            </p>
          </div>
        ) : (
          <CoordinatesInput onSubmit={(p) => select(p, 16)} />
        )}
        {value ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
            <X data-icon="inline-start" /> Remove pin
          </Button>
        ) : null}
      </div>
      {geoError ? <p className="text-caption text-destructive-soft-foreground">{geoError}</p> : null}
    </div>
  );
}

function Pin() {
  return (
    <div className="relative -mb-1 flex flex-col items-center drop-shadow-md" aria-hidden>
      <span className="grid size-9 place-items-center rounded-full border-[3px] border-brand-900 bg-pop-400">
        <span className="size-2.5 rounded-full bg-brand-900" />
      </span>
      <span className="-mt-1 h-3 w-1 rounded-b-full bg-brand-900" />
    </div>
  );
}

function PlaceSearch({ onPick }: { onPick: (place: Place) => void }) {
  const [term, setTerm] = useState('');
  const [open, setOpen] = useState(false);
  const debounced = useDebouncedValue(term, 350);
  const { data: results = [], isFetching, isError } = usePlaceSearch(debounced);
  const showList = open && debounced.trim().length >= 3;

  return (
    <div className="relative min-w-0 flex-1">
      <InputGroup className="bg-card shadow-md">
        <InputGroupAddon>
          {isFetching ? <LoaderCircle className="animate-spin" /> : <Search />}
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          value={term}
          placeholder="Search an address or place"
          aria-label="Search an address or place"
          onChange={(e) => {
            setTerm(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault(); // don't submit the surrounding form
              if (results[0]) {
                onPick(results[0]);
                setOpen(false);
              }
            }
          }}
        />
        {term ? (
          <InputGroupAddon align="inline-end">
            <InputGroupButton size="icon-xs" aria-label="Clear search" onClick={() => setTerm('')}>
              <X />
            </InputGroupButton>
          </InputGroupAddon>
        ) : null}
      </InputGroup>
      {showList ? (
        <ul
          role="listbox"
          className="absolute inset-x-0 top-full z-10 mt-1 max-h-64 overflow-auto rounded-xl bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/10"
        >
          {isError ? (
            <li className="px-3 py-2 text-caption text-muted-foreground">Search is unavailable right now.</li>
          ) : results.length === 0 && !isFetching ? (
            <li className="px-3 py-2 text-caption text-muted-foreground">No places found.</li>
          ) : (
            results.map((p) => (
              <li key={p.id} role="option" aria-selected={false}>
                <button
                  type="button"
                  className="flex w-full flex-col items-start rounded-lg px-3 py-2 text-left hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onPick(p);
                    setTerm(p.name);
                    setOpen(false);
                  }}
                >
                  <span className="text-sm font-semibold">{p.name}</span>
                  {p.detail ? <span className="text-caption text-muted-foreground">{p.detail}</span> : null}
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}

/** Fallback for people who already have coordinates: "-1.9441, 30.0619". */
function CoordinatesInput({ onSubmit }: { onSubmit: (p: LatLng) => void }) {
  const [text, setText] = useState('');
  const parsed = parseCoordinates(text);
  return (
    <div className="flex w-full max-w-sm items-center gap-2">
      <InputGroup className="h-9">
        <InputGroupInput
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (parsed) onSubmit(parsed);
            }
          }}
          placeholder="Or paste coordinates: -1.9441, 30.0619"
          aria-label="Coordinates"
          aria-invalid={text !== '' && !parsed}
          className="text-caption"
        />
      </InputGroup>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!parsed}
        onClick={() => parsed && onSubmit(parsed)}
      >
        Go
      </Button>
    </div>
  );
}

function parseCoordinates(text: string): LatLng | null {
  const m = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(text);
  if (!m) return null;
  const latitude = Number(m[1]);
  const longitude = Number(m[2]);
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return { latitude, longitude };
}

/** 7 decimals = the backend's Decimal(10, 7) column (~1 cm). */
const round = (n: number) => Math.round(n * 1e7) / 1e7;
