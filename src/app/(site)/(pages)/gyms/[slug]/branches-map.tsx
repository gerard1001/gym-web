'use client';

import { type PlacesMapProps, PlacesMap } from '@/components/map';

/** Client boundary for the lazy map on the (server-rendered) gym page. */
export function BranchesMap(props: PlacesMapProps) {
  return <PlacesMap {...props} className="h-64" />;
}
