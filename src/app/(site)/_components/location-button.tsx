'use client';

import { ChevronDown, LoaderCircle, LocateFixed, Search } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { usePublicAreas } from '@/features/public/queries';
import { chooseVisitorPlace, requestVisitorLocation, useVisitorLocation } from '@/hooks/use-visitor-location';
import { cn } from '@/lib/utils';

import { PlaceAutocomplete } from './place-autocomplete';

/**
 * "Near Remera" for a picked place; "Near Kacyiru, Kigali" (the nearest area with gyms) for the
 * visitor's own position, "Near you" until that is known; null without a location.
 */
export function useNearLabel() {
  const t = useTranslations('site.location');
  const place = useNearPlace();
  if (place === null) return null;
  return place ? t('nearPlace', { place }) : t('nearYou');
}

/** The place lists are sorted from ("Remera", "Kacyiru, Kigali"); '' while unknown; null without a location. */
export function useNearPlace() {
  const { location, near } = useVisitorLocation();
  const areas = usePublicAreas({ near });
  if (!location) return null;
  if (location.label) return location.label;
  const a = areas.data?.[0];
  return a ? [a.name, a.city].filter(Boolean).join(', ') : '';
}

/**
 * "Use my location" for buttons outside the location menu: if the browser refuses or can't tell,
 * a toast says why (the menu shows the same words inline). Nothing silently resets.
 */
export function useLocateMe() {
  const t = useTranslations('site.location');
  const { status } = useVisitorLocation();
  const locate = async () => {
    const result = await requestVisitorLocation();
    if (result === 'ok') return;
    toast.error(result === 'denied' ? t('deniedTitle') : t('unavailableTitle'), {
      description: result === 'denied' ? t('denied') : t('unavailable'),
    });
  };
  return {
    locate,
    locating: status === 'locating',
    failed: status === 'denied' || status === 'unavailable',
    status,
  };
}

/** Where lists are sorted from: a calm accent dot with a soft halo, like "you" on the map. */
export function HereDot({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn('relative grid size-4 shrink-0 place-items-center', className)}>
      <span className="absolute inset-0 rounded-full bg-link/20" />
      <span className="size-2 rounded-full bg-link ring-2 ring-card" />
    </span>
  );
}

/**
 * The location control in every public header: shows where lists are sorted from, and lets the
 * visitor share their location, pick an area instead, or stop using it.
 */
export function LocationButton({ className }: { className?: string }) {
  const t = useTranslations('site.location');
  const { location, status, request, clear } = useVisitorLocation();
  const label = useNearLabel();
  const popular = usePublicAreas({});
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'inline-flex h-10 max-w-64 items-center gap-2 rounded-full border bg-card pr-3 pl-2.5 text-sm font-medium transition-colors hover:border-foreground/40',
            !location && 'border-dashed text-muted-foreground',
            className,
          )}
        >
          {location ? <HereDot /> : <LocateFixed className="size-4 shrink-0" aria-hidden />}
          <span className="truncate">{label ?? t('set')}</span>
          <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 p-2">
        <button
          type="button"
          onClick={() => request()}
          disabled={status === 'locating'}
          className="flex w-full items-center gap-3 rounded-lg p-2.5 text-left hover:bg-muted disabled:opacity-70"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-link">
            {status === 'locating' ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            ) : (
              <LocateFixed className="size-4" aria-hidden />
            )}
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold">
              {status === 'locating' ? t('locating') : t('useMine')}
            </span>
            <span className="block text-caption text-muted-foreground">{t('useMineHint')}</span>
          </span>
        </button>
        {status === 'denied' || status === 'unavailable' ? (
          <p role="status" className="mx-2.5 mb-1 text-caption text-destructive-soft-foreground">
            {status === 'denied' ? t('denied') : t('unavailable')}
          </p>
        ) : null}

        <div className="m-1.5 flex h-10 items-center gap-2 rounded-lg border px-3 focus-within:border-ring">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <PlaceAutocomplete
            placeholder={t('typePlace')}
            onPicked={() => setOpen(false)}
            className="min-w-0 flex-1"
            inputClassName="text-sm"
          />
        </div>
        {popular.data?.length ? (
          <div className="flex flex-wrap gap-1.5 px-2 pt-1 pb-2">
            {popular.data
              .filter((a) => a.lat !== null && a.lng !== null)
              .slice(0, 4)
              .map((a) => (
                <button
                  key={`${a.name}-${a.city}`}
                  type="button"
                  onClick={() => {
                    chooseVisitorPlace({ lat: a.lat!, lng: a.lng!, label: a.name });
                    setOpen(false);
                  }}
                  className="h-7 rounded-full border px-2.5 text-caption font-medium hover:border-foreground/40"
                >
                  {a.name}
                </button>
              ))}
          </div>
        ) : null}

        {location ? (
          <button
            type="button"
            onClick={() => {
              clear();
              setOpen(false);
            }}
            className="w-full rounded-lg border-t p-2.5 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            {t('stop')}
          </button>
        ) : null}
        <p className="px-2.5 pt-1 pb-1.5 text-caption text-muted-foreground">
          {t('privacy')}{' '}
          <Link href="/gyms" className="text-link hover:underline" onClick={() => setOpen(false)}>
            {t('browseAll')}
          </Link>
        </p>
      </PopoverContent>
    </Popover>
  );
}
