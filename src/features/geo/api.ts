import type { LatLng, Place } from './types';

/**
 * Address search via Photon (OpenStreetMap data, free, no key, built for search-as-you-type).
 * Called straight from the browser: the backend isn't involved. Results are biased toward
 * Kigali, not limited to it. Swap the base URL here to self-host Photon later.
 */
const PHOTON = 'https://photon.komoot.io';
const KIGALI: LatLng = { latitude: -1.9441, longitude: 30.0619 };

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    osm_type: string;
    osm_id: number;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    city?: string;
    county?: string;
    state?: string;
    country?: string;
    countrycode?: string;
  };
};

function toPlace({ geometry, properties: p }: PhotonFeature): Place {
  const street = [p.street, p.housenumber].filter(Boolean).join(' ') || null;
  const name = p.name ?? street ?? p.district ?? p.city ?? 'Unnamed place';
  const detail = [...new Set([p.name ? street : null, p.district, p.city, p.country].filter(Boolean))].join(
    ', ',
  );
  return {
    id: `${p.osm_type}${p.osm_id}`,
    name,
    detail,
    street,
    district: p.district ?? null,
    city: p.city ?? p.county ?? null,
    countryCode: p.countrycode ?? null,
    longitude: geometry.coordinates[0],
    latitude: geometry.coordinates[1],
  };
}

async function photon(path: string, params: Record<string, string | number>, signal?: AbortSignal) {
  const search = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  const res = await fetch(`${PHOTON}${path}?${search}`, { signal });
  if (!res.ok) throw new Error(`Address lookup failed (${res.status})`);
  const body = (await res.json()) as { features: PhotonFeature[] };
  return body.features.map(toPlace);
}

export const geoApi = {
  search: (q: string, near: LatLng = KIGALI, signal?: AbortSignal) =>
    photon('/api/', { q, limit: 6, lang: 'en', lat: near.latitude, lon: near.longitude }, signal),
  reverse: ({ latitude, longitude }: LatLng, signal?: AbortSignal) =>
    photon('/reverse', { lat: latitude, lon: longitude, lang: 'en', limit: 1 }, signal).then(
      (r) => r[0] ?? null,
    ),
};

export const DEFAULT_CENTER = KIGALI;
