/**
 * Routes from the visitor to a gym, from the public OpenStreetMap routing servers (OSRM, run by
 * FOSSGIS at routing.openstreetmap.de): free and keyless, fine for light use, not a production
 * service. Swap BASE for our own OSRM (or a paid API) before launch. Called from the browser only
 * when the visitor asks for directions; the start point is rounded to ~100 m.
 */
const BASE = 'https://routing.openstreetmap.de';

export type RouteProfile = 'foot' | 'car';
export type LatLng = { latitude: number; longitude: number };

export type RouteStep = {
  /** OSRM maneuver: depart, turn, new name, continue, roundabout, rotary, fork, merge, end of road, arrive… */
  type: string;
  modifier: string | null;
  /** Street name ('' when the road has none). */
  name: string;
  /** Roundabout exit number, when there is one. */
  exit: number | null;
  /** Metres to the next step. */
  distance: number;
};

export type Route = {
  /** Metres and seconds along the road. */
  distance: number;
  duration: number;
  /** [lng, lat] points of the line to draw. */
  line: [number, number][];
  steps: RouteStep[];
};

type OsrmResponse = {
  code: string;
  routes?: {
    distance: number;
    duration: number;
    geometry: { coordinates: [number, number][] };
    legs: {
      steps: {
        distance: number;
        name: string;
        maneuver: { type: string; modifier?: string; exit?: number };
      }[];
    }[];
  }[];
};

const round = (n: number) => Math.round(n * 1000) / 1000;

export const directionsApi = {
  route: async (
    profile: RouteProfile,
    from: LatLng,
    to: LatLng,
    signal?: AbortSignal,
  ): Promise<Route | null> => {
    const points = `${round(from.longitude)},${round(from.latitude)};${to.longitude},${to.latitude}`;
    const res = await fetch(
      `${BASE}/routed-${profile}/route/v1/driving/${points}?overview=full&geometries=geojson&steps=true`,
      { signal },
    );
    if (!res.ok) throw new Error(`Route lookup failed (${res.status})`);
    const body = (await res.json()) as OsrmResponse;
    const r = body.code === 'Ok' ? body.routes?.[0] : undefined;
    if (!r) return null;
    return {
      distance: r.distance,
      duration: r.duration,
      line: r.geometry.coordinates,
      steps: (r.legs[0]?.steps ?? []).map((s) => ({
        type: s.maneuver.type,
        modifier: s.maneuver.modifier ?? null,
        name: s.name,
        exit: s.maneuver.exit ?? null,
        distance: s.distance,
      })),
    };
  },
};
