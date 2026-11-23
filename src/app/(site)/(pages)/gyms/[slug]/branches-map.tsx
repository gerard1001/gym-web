'use client';

import { type PlacesMapProps, PlacesMap } from '@/components/map';
import { cn } from '@/lib/utils';

/** Client boundary for the lazy map on the (server-rendered) gym page. */
export function BranchesMap({ className, ...props }: PlacesMapProps) {
  return <PlacesMap {...props} className={cn('h-64', className)} />;
}
