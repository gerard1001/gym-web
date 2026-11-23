'use client';

import { useSyncExternalStore } from 'react';

/**
 * Where lists are sorted from: the visitor's own position (asked only when they press "Use my
 * location", never on page load) or a place they picked ("Remera"). Kept in this browser only and
 * sent to our API rounded to ~100 m, so every list can put the closest gyms first.
 * "Don't use my location" forgets it.
 */
export type VisitorLocation = {
  lat: number;
  lng: number;
  at: number;
  /** A picked place's name; none for the device's own position. */
  label?: string;
};
export type LocationStatus = 'idle' | 'locating' | 'denied' | 'unavailable';

const KEY = 'gympin-near';
/** A position older than this is asked for again on the next "Use my location". */
const MAX_AGE_MS = 1000 * 60 * 60 * 12;

type State = { location: VisitorLocation | null; status: LocationStatus };
let state: State = { location: null, status: 'idle' };
let loaded = false;
const listeners = new Set<() => void>();

function emit(next: Partial<State>) {
  state = { ...state, ...next };
  for (const l of listeners) l();
}

function load() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    const saved = raw ? (JSON.parse(raw) as VisitorLocation) : null;
    if (saved && Number.isFinite(saved.lat) && Number.isFinite(saved.lng))
      state = { ...state, location: saved };
  } catch {
    // private mode or a bad value: start without a location
  }
}

function subscribe(onChange: () => void) {
  load();
  listeners.add(onChange);
  // another tab chose or cleared a location
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    loaded = false;
    state = { ...state, location: null };
    load();
    onChange();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onStorage);
  };
}

const SERVER: State = { location: null, status: 'idle' };

/** Asks the browser for the visitor's position; resolves with how it went (callers show errors). */
export function requestVisitorLocation(): Promise<'ok' | 'denied' | 'unavailable'> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    emit({ status: 'unavailable' });
    return Promise.resolve('unavailable');
  }
  emit({ status: 'locating' });
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const location = { lat: pos.coords.latitude, lng: pos.coords.longitude, at: Date.now() };
        try {
          localStorage.setItem(KEY, JSON.stringify(location));
        } catch {
          // kept for this visit only
        }
        emit({ location, status: 'idle' });
        resolve('ok');
      },
      (err) => {
        const status = err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable';
        emit({ status });
        resolve(status);
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: MAX_AGE_MS },
    );
  });
}

/** Sort from a place the visitor picked (an area, a street, a landmark) instead of their position. */
export function chooseVisitorPlace(place: { lat: number; lng: number; label: string }) {
  const location = { ...place, at: Date.now() };
  try {
    localStorage.setItem(KEY, JSON.stringify(location));
  } catch {
    // kept for this visit only
  }
  emit({ location, status: 'idle' });
}

export function clearVisitorLocation() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // nothing stored
  }
  emit({ location: null, status: 'idle' });
}

/** "lat,lng" rounded to ~100 m: enough to sort by distance, not a street address. */
export const nearParam = (l: VisitorLocation | null) =>
  l ? `${l.lat.toFixed(3)},${l.lng.toFixed(3)}` : undefined;

export function useVisitorLocation() {
  const s = useSyncExternalStore(
    subscribe,
    () => state,
    () => SERVER,
  );
  return { ...s, near: nearParam(s.location), request: requestVisitorLocation, clear: clearVisitorLocation };
}
