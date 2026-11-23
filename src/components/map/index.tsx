'use client';

import dynamic from 'next/dynamic';

import { Skeleton } from '@/components/ui/skeleton';

export type { LocationPickerProps } from './location-picker';
export type { MapPlace, MapStyleKey, PlacesMapProps } from './places-map';

/**
 * The map needs the browser (WebGL) and is ~250 KB, so it is loaded only when a form that
 * uses it is shown, and never rendered on the server.
 */
export const LocationPicker = dynamic(() => import('./location-picker'), {
  ssr: false,
  loading: () => <Skeleton className="h-80 w-full rounded-xl sm:h-96" />,
});

/** Read-only map of places (gyms, branches); same lazy, client-only loading. */
export const PlacesMap = dynamic(() => import('./places-map'), {
  ssr: false,
  loading: () => <Skeleton className="h-80 w-full rounded-2xl" />,
});
