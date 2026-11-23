'use client';

import { LoaderCircle, LocateFixed, MapPin, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { useVisitorLocation } from '@/hooks/use-visitor-location';
import { cn } from '@/lib/utils';

import { HereDot, useLocateMe, useNearLabel } from '../../_components/location-button';
import { PlaceAutocomplete } from '../../_components/place-autocomplete';

/**
 * What + where, sent to the gym list. "Where" suggests areas and places as the visitor types;
 * picking one (or sharing their location) turns it into a chip, and the list sorts by distance
 * from there. Phones: three full-width rows (what, where with a locate button inside, search).
 * Larger screens: one row with a "Near me" button.
 */
export function HeroSearch() {
  const t = useTranslations('site.landing.search');
  const { location, clear } = useVisitorLocation();
  const { locate, locating } = useLocateMe();
  const nearLabel = useNearLabel();
  return (
    <form
      action="/gyms"
      role="search"
      className="mx-auto mt-7 grid max-w-4xl grid-cols-1 rounded-2xl border bg-card p-1.5 text-left shadow-[0_10px_30px_-14px_rgb(0_0_0/0.18)] transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-4 focus-within:ring-ring/15 sm:mt-9 sm:flex sm:items-center sm:gap-2 sm:p-2"
    >
      <label className="flex min-h-14 flex-1 items-center gap-3 px-3">
        <Search className="size-[1.125rem] shrink-0 text-muted-foreground" aria-hidden />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-xs font-semibold text-muted-foreground">{t('what')}</span>
          <input
            name="q"
            placeholder={t('whatPlaceholder')}
            className="h-6 bg-transparent text-[0.9375rem] font-medium outline-none placeholder:font-normal placeholder:text-muted-foreground"
          />
        </span>
      </label>

      <span aria-hidden className="mx-3 h-px bg-border sm:mx-0 sm:h-9 sm:w-px" />

      <div className="flex min-h-14 flex-1 items-center gap-3 pr-1.5 pl-3 sm:pr-3">
        <MapPin className="size-[1.125rem] shrink-0 text-muted-foreground" aria-hidden />
        <span className="flex min-w-0 flex-1 flex-col items-start">
          <span className="text-xs font-semibold text-muted-foreground">{t('where')}</span>
          {location ? (
            <>
              <input type="hidden" name="near" value="me" />
              <span className="mt-0.5 inline-flex h-6 max-w-full items-center gap-1.5 rounded-full bg-accent pr-1 pl-1.5 text-sm font-semibold text-accent-foreground">
                <HereDot className="size-3.5" />
                <span className="truncate">{nearLabel ?? t('nearMe')}</span>
                <button
                  type="button"
                  onClick={clear}
                  aria-label={t('searchElsewhere')}
                  className="grid size-5 shrink-0 place-items-center rounded-full hover:bg-brand-100 dark:hover:bg-white/10"
                >
                  <X className="size-3" />
                </button>
              </span>
            </>
          ) : (
            <PlaceAutocomplete
              name="city"
              placeholder={t('wherePlaceholder')}
              className="w-full"
              inputClassName="h-6 text-[0.9375rem] font-medium"
            />
          )}
        </span>
        {/* phones: "use my location" as a round button inside the field */}
        {!location ? (
          <button
            type="button"
            onClick={() => void locate()}
            disabled={locating}
            aria-label={t('nearMe')}
            className="grid size-10 shrink-0 place-items-center rounded-full border text-link transition-colors hover:bg-accent disabled:opacity-70 sm:hidden"
          >
            {locating ? <LoaderCircle className="size-4 animate-spin" /> : <LocateFixed className="size-4" />}
          </button>
        ) : null}
      </div>

      {!location ? (
        <Button
          type="button"
          variant="outline"
          className="h-13 border-border/70 max-sm:hidden"
          onClick={() => void locate()}
          disabled={locating}
        >
          <LocateFixed data-icon="inline-start" /> {locating ? t('locating') : t('nearMe')}
        </Button>
      ) : null}
      <Button type="submit" className={cn('mt-1.5 h-12 sm:mt-0 sm:h-13 sm:px-7')}>
        {t('submit')}
      </Button>
    </form>
  );
}
