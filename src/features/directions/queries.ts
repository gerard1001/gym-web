'use client';

import { useQuery } from '@tanstack/react-query';

import { type LatLng, type RouteProfile, directionsApi } from './api';

export const directionsKeys = {
  all: ['directions'] as const,
  route: (profile: RouteProfile, from: LatLng, to: LatLng) =>
    [
      ...directionsKeys.all,
      profile,
      from.latitude.toFixed(3),
      from.longitude.toFixed(3),
      to.latitude.toFixed(5),
      to.longitude.toFixed(5),
    ] as const,
};

/** The road route between two points; nothing is asked until both are known. */
export function useRoute(profile: RouteProfile, from: LatLng | null, to: LatLng | null) {
  return useQuery({
    queryKey: from && to ? directionsKeys.route(profile, from, to) : [...directionsKeys.all, 'none'],
    queryFn: ({ signal }) => directionsApi.route(profile, from!, to!, signal),
    enabled: !!from && !!to,
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
}
