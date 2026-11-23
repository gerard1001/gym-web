'use client';

import { Dumbbell, MapPin } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';

import { usePlaceSearch } from '@/features/geo/queries';
import { usePublicAreas } from '@/features/public/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { chooseVisitorPlace } from '@/hooks/use-visitor-location';
import { cn } from '@/lib/utils';

type Suggestion = {
  id: string;
  kind: 'area' | 'place';
  label: string;
  detail: string;
  lat: number;
  lng: number;
};

/**
 * "Where", with suggestions as the visitor types: first the areas that have gyms (instant, with
 * how many), then places in Rwanda from OpenStreetMap (streets, landmarks, neighbourhoods).
 * Picking one makes it the point every list is sorted from ("Near Remera"). Typing without
 * picking still submits the text as `name`.
 */
export function PlaceAutocomplete({
  name,
  placeholder,
  onPicked,
  autoFocus,
  className,
  inputClassName,
}: {
  name?: string;
  placeholder: string;
  onPicked?: () => void;
  autoFocus?: boolean;
  className?: string;
  inputClassName?: string;
}) {
  const t = useTranslations('site.location');
  const id = useId();
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const term = useDebouncedValue(value.trim(), 250);
  const areas = usePublicAreas({});
  const places = usePlaceSearch(term);

  const q = value.trim().toLowerCase();
  const areaHits: Suggestion[] = q
    ? (areas.data ?? [])
        .filter(
          (a) =>
            a.lat !== null &&
            a.lng !== null &&
            [a.name, a.district, a.city].some((v) => v?.toLowerCase().includes(q)),
        )
        .slice(0, 4)
        .map((a) => ({
          id: `area-${a.name}-${a.city}`,
          kind: 'area',
          label: a.name,
          detail: [
            [a.district, a.city].filter((v) => v && v !== a.name).join(', '),
            t('gymCount', { count: a.gymCount }),
          ]
            .filter(Boolean)
            .join(' · '),
          lat: a.lat!,
          lng: a.lng!,
        }))
    : [];
  const taken = new Set(areaHits.map((a) => a.label.toLowerCase()));
  const placeHits: Suggestion[] =
    term.length >= 3
      ? (places.data ?? [])
          .filter((p) => p.countryCode?.toLowerCase() === 'rw' && !taken.has(p.name.toLowerCase()))
          .slice(0, 5)
          .map((p) => ({
            id: p.id,
            kind: 'place',
            label: p.name,
            detail: p.detail,
            lat: p.latitude,
            lng: p.longitude,
          }))
      : [];
  const items = [...areaHits, ...placeHits];
  const show = open && q.length > 0 && (items.length > 0 || places.isFetching);

  const pick = (s: Suggestion) => {
    chooseVisitorPlace({ lat: s.lat, lng: s.lng, label: s.label });
    setValue(s.label);
    setOpen(false);
    setActive(-1);
    onPicked?.();
  };

  return (
    <div className={cn('relative', className)}>
      <input
        name={name}
        value={value}
        autoFocus={autoFocus}
        autoComplete="off"
        role="combobox"
        aria-expanded={show}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
        aria-label={placeholder}
        placeholder={placeholder}
        onChange={(e) => {
          setValue(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (!show) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((a) => (a + 1) % items.length);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((a) => (a <= 0 ? items.length - 1 : a - 1));
          } else if (e.key === 'Enter' && active >= 0 && items[active]) {
            e.preventDefault();
            pick(items[active]);
          } else if (e.key === 'Escape') {
            setOpen(false);
          }
        }}
        className={cn(
          'w-full bg-transparent outline-none placeholder:font-normal placeholder:text-muted-foreground',
          inputClassName,
        )}
      />
      {show ? (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label={t('suggestions')}
          className="absolute top-[calc(100%+0.5rem)] right-0 left-0 z-40 max-h-80 min-w-64 overflow-y-auto rounded-xl border bg-popover p-1 text-left text-popover-foreground shadow-lg"
        >
          {items.map((s, i) => (
            <li
              key={s.id}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              // keep focus in the input so the list doesn't close before the pick lands
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(s)}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2',
                i === active ? 'bg-muted' : 'hover:bg-muted/60',
              )}
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                {s.kind === 'area' ? (
                  <Dumbbell className="size-4" aria-hidden />
                ) : (
                  <MapPin className="size-4" aria-hidden />
                )}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{s.label}</span>
                <span className="block truncate text-caption text-muted-foreground">{s.detail}</span>
              </span>
            </li>
          ))}
          {items.length === 0 ? (
            <li className="px-3 py-2.5 text-caption text-muted-foreground">{t('searching')}</li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
