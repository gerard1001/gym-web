'use client';

import { Car, Footprints } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useVisitorLocation } from '@/hooks/use-visitor-location';
import { cn } from '@/lib/utils';

import { travel } from '../../../_components/open-status';

/** Straight-line km between two points (good enough at city scale), one decimal. */
function km(aLat: number, aLng: number, bLat: number, bLng: number) {
  const rad = Math.PI / 180;
  const dLat = (bLat - aLat) * rad;
  const dLng = (bLng - aLng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLng / 2) ** 2;
  return Math.round(6371 * 2 * Math.asin(Math.sqrt(h)) * 10) / 10;
}

/**
 * "1.2 km from you · 15 min walk" (or "from Remera" for a picked place). Only in the browser and
 * only with a location: the page itself is the same for everyone.
 */
export function DistanceFromYou({
  latitude,
  longitude,
  className,
}: {
  latitude: number | null;
  longitude: number | null;
  className?: string;
}) {
  const t = useTranslations('site.gym.distance');
  const { location } = useVisitorLocation();
  if (!location || latitude === null || longitude === null) return null;
  const d = km(location.lat, location.lng, latitude, longitude);
  const trip = travel(d);
  const Icon = trip.mode === 'walk' ? Footprints : Car;
  return (
    <span className={cn('inline-flex items-center gap-1.5 font-semibold text-link tabular-nums', className)}>
      <Icon className="size-4 shrink-0" aria-hidden />
      {location.label ? t('fromPlace', { km: d, place: location.label }) : t('fromYou', { km: d })}
      <span className="font-normal text-muted-foreground">
        · {t(trip.mode === 'walk' ? 'walk' : 'ride', { min: trip.min })}
      </span>
    </span>
  );
}
