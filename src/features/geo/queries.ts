'use client';

import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query';

import { geoApi } from './api';
import type { LatLng } from './types';

export const geoKeys = {
  all: ['geo'] as const,
  search: (q: string) => [...geoKeys.all, 'search', q] as const,
  // ~11 m precision is plenty for "which street is this"; avoids a lookup per pixel dragged.
  reverse: (p: LatLng) => [...geoKeys.all, 'reverse', p.latitude.toFixed(4), p.longitude.toFixed(4)] as const,
};

const DAY = 24 * 60 * 60 * 1000;

export const placeSearchQuery = (q: string) =>
  queryOptions({
    queryKey: geoKeys.search(q),
    queryFn: ({ signal }) => geoApi.search(q, undefined, signal),
    enabled: q.trim().length >= 3,
    staleTime: DAY,
    placeholderData: keepPreviousData,
  });

/** Address suggestions; pass an already-debounced term. */
export function usePlaceSearch(q: string) {
  return useQuery(placeSearchQuery(q.trim()));
}

/** The nearest named place to a point, e.g. to show "Near KG 7 Avenue, Kigali". */
export function useReverseGeocode(point: LatLng | null) {
  return useQuery({
    queryKey: point ? geoKeys.reverse(point) : [...geoKeys.all, 'reverse', 'none'],
    queryFn: ({ signal }) => geoApi.reverse(point!, signal),
    enabled: !!point,
    staleTime: DAY,
  });
}
