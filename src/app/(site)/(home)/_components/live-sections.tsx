'use client';

import { ArrowRight, CalendarDays, Clock, MapPin, Tag, TriangleAlert } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  usePublicActivities,
  usePublicGyms,
  usePublicPrices,
  useUpcomingClasses,
} from '@/features/public/queries';
import { useVisitorLocation } from '@/hooks/use-visitor-location';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { PublicGymListItem, PublicPriceKind, PublicUpcomingClass } from '@/shared';

import { GymGridCard } from '../../_components/gym-grid-card';

const time = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Kigali' }).format(
    new Date(iso),
  );

/* ─── Around you right now ──────────────────────────────────────────────────── */

/** Four live facts: near the visitor when they shared a location, across GymPin otherwise. */
export function RightNow({ stats }: { stats: { listedGyms: number; cities: number } | null }) {
  const t = useTranslations('site.landing.now');
  const { near, location } = useVisitorLocation();
  const nearby = usePublicGyms({ near, radiusKm: 5, pageSize: 48 });
  const next = useUpcomingClasses({ near, radiusKm: near ? 5 : undefined, hours: 12, limit: 1 });
  const prices = usePublicPrices({});

  const facts = near
    ? (() => {
        const items = nearby.data?.items ?? [];
        const open = items.filter((g) => g.openNow === true).length;
        const dayPasses = items.map((g) => g.cheapestDayPass).filter((v): v is number => v !== null);
        const cls = next.data?.[0];
        return [
          {
            icon: MapPin,
            value: t('gyms', { count: nearby.data?.total ?? 0 }),
            label: location?.label ? t('within5Of', { place: location.label }) : t('within5'),
            href: '/gyms',
          },
          { icon: Clock, value: t('openNow', { count: open }), label: t('openNowHint'), href: '/gyms' },
          cls
            ? {
                icon: CalendarDays,
                value: time(cls.startsAt),
                label: t('nextClass', { name: cls.name, gym: cls.gym.name }),
                href: `/gyms/${cls.gym.slug}?tab=classes`,
              }
            : { icon: CalendarDays, value: '—', label: t('noClass'), href: '/gyms' },
          {
            icon: Tag,
            value: dayPasses.length ? formatMoney(Math.min(...dayPasses), items[0]!.currency) : '—',
            label: t('cheapestNear'),
            href: '/gyms',
          },
        ];
      })()
    : [
        {
          icon: MapPin,
          value: t('gyms', { count: stats?.listedGyms ?? 0 }),
          label: t('listed'),
          href: '/gyms',
        },
        {
          icon: MapPin,
          value: t('cities', { count: stats?.cities ?? 0 }),
          label: t('citiesHint'),
          href: '/gyms',
        },
        {
          icon: Tag,
          value: t('gyms', { count: prices.data?.stats.gymsWithPrices ?? 0 }),
          label: t('showPrices'),
          href: '/gyms',
        },
        {
          icon: Clock,
          value: t('gyms', { count: prices.data?.stats.openBefore6 ?? 0 }),
          label: t('early'),
          href: '/gyms',
        },
      ];

  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <p className="flex items-center gap-2 border-b px-5 py-3 text-caption font-semibold text-muted-foreground">
        <span aria-hidden className="size-1.5 rounded-full bg-success motion-safe:animate-pulse" />
        {near ? t('titleNear') : t('titleAll')}
      </p>
      <div className="grid grid-cols-2 gap-px bg-border lg:grid-cols-4">
        {facts.map((f, i) => (
          <Link
            key={i}
            href={f.href as Route}
            className="group flex items-center gap-3.5 bg-card px-4 py-3.5 transition-colors hover:bg-muted/40 sm:px-5 sm:py-4"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-link transition-colors group-hover:bg-primary group-hover:text-primary-foreground max-sm:hidden">
              <f.icon className="size-4" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block font-heading text-title font-extrabold tabular-nums sm:text-h3">
                {f.value}
              </span>
              <span className="line-clamp-2 block text-caption text-muted-foreground sm:truncate">
                {f.label}
              </span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

/* ─── Classes starting soon + what to train ─────────────────────────────────── */

export function ClassesSoon() {
  const t = useTranslations('site.landing.classes');
  const ta = useTranslations('gymPage.amenities');
  const { near } = useVisitorLocation();
  const classes = useUpcomingClasses({ near, radiusKm: near ? 10 : undefined, hours: 12, limit: 6 });
  const activities = usePublicActivities({ near, radiusKm: near ? 5 : undefined });
  const items = classes.data ?? [];

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="overflow-hidden rounded-2xl border bg-card">
        {classes.isPending ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-title">{t('emptyTitle')}</p>
            <p className="mt-1 text-body text-muted-foreground">{t('emptyBody')}</p>
          </div>
        ) : (
          items.map((c, i) => (
            <div
              key={c.sessionId}
              className={cn(
                'grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-x-3 border-b px-4 py-3.5 last:border-b-0 sm:grid-cols-[3.75rem_minmax(0,1fr)_9rem_auto] sm:gap-x-5 sm:px-5 sm:py-4',
                // phones: the next four are enough; the rest are on the gyms' pages
                i >= 4 && 'max-sm:hidden',
                i === 3 && 'max-sm:border-b-0',
              )}
            >
              <span className="font-heading text-title font-bold tabular-nums sm:text-h3">
                {time(c.startsAt)}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold">{c.name}</span>
                <span className="block truncate text-caption text-muted-foreground tabular-nums">
                  {[c.gym.name, c.gym.area, c.distanceKm !== null ? t('km', { km: c.distanceKm }) : null]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
                <Places c={c} className="mt-0.5 sm:hidden" />
              </span>
              <Places c={c} className="max-sm:hidden" />
              <Button asChild variant="outline" size="sm" className="w-20 sm:w-24">
                <Link href={`/gyms/${c.gym.slug}?tab=classes`}>{c.isFull ? t('waitlist') : t('book')}</Link>
              </Button>
            </div>
          ))
        )}
      </div>

      <aside className="rounded-2xl border bg-card p-5">
        <p className="text-title">{t('trainTitle')}</p>
        <p className="text-caption text-muted-foreground">{near ? t('trainNear') : t('trainAll')}</p>
        {activities.data?.activities.length ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {(activities.data?.activities ?? []).slice(0, 10).map((a) => (
              <Link
                key={a.key}
                href={`/gyms?q=${encodeURIComponent(a.key)}` as Route}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-caption font-medium hover:border-foreground/40"
              >
                {a.key} <span className="text-muted-foreground tabular-nums">{a.count}</span>
              </Link>
            ))}
          </div>
        ) : null}
        {activities.data?.amenities.length ? (
          <div className={cn('mt-4', activities.data.activities.length && 'mt-5 border-t pt-4')}>
            <p className="text-sm font-semibold">{t('goodToHave')}</p>
            <div className="mt-1 grid grid-cols-2 gap-x-5">
              {activities.data.amenities.slice(0, 6).map((a) => (
                <Link
                  key={a.key}
                  href={`/gyms?q=${encodeURIComponent(ta(a.key))}` as Route}
                  className="flex justify-between border-t py-2 text-sm first:border-t-0 hover:text-link [&:nth-child(2)]:border-t-0"
                >
                  <span className="truncate">{ta(a.key)}</span>
                  <span className="text-muted-foreground tabular-nums">{a.count}</span>
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </aside>
    </div>
  );
}

/** "6 places left" (amber with a sign when only a few), "Full", or open to all. */
function Places({ c, className }: { c: PublicUpcomingClass; className?: string }) {
  const t = useTranslations('site.landing.classes');
  const few = !c.isFull && c.placesLeft !== null && c.placesLeft <= 3;
  return (
    <span
      className={cn(
        'flex items-center gap-1 text-caption',
        c.isFull ? 'text-muted-foreground' : few ? 'text-warning-soft-foreground' : '',
        className,
      )}
    >
      {few ? <TriangleAlert className="size-3.5" aria-hidden /> : null}
      {c.isFull ? t('full') : c.placesLeft === null ? t('open') : t('placesLeft', { count: c.placesLeft })}
    </span>
  );
}

/* ─── Prices ────────────────────────────────────────────────────────────────── */

const KINDS: PublicPriceKind[] = ['dayPass', 'monthly', 'threeMonths', 'year'];

export function PricesNearby({ initial }: { initial: PublicGymListItem[] }) {
  const t = useTranslations('site.landing.prices');
  const { near } = useVisitorLocation();
  const prices = usePublicPrices({ near, radiusKm: near ? 5 : undefined });
  const gyms = usePublicGyms(near ? { near, radiusKm: 5, pageSize: 4 } : { pageSize: 4 });
  const cards = (gyms.data?.items ?? (near ? [] : initial)).slice(0, 4);
  const p = prices.data;

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <div className="rounded-2xl border bg-card p-5 sm:p-6">
        <p className="text-title">{near ? t('rangeNear') : t('rangeAll')}</p>
        <p className="text-caption text-muted-foreground">{t('rangeHint')}</p>
        <div className="mt-5 space-y-5">
          {KINDS.map((k) => {
            const s = p?.kinds[k];
            if (!s) return null;
            const span = s.max - s.min || 1;
            // a little air on both sides of the bar so the ends never touch the card edge
            const pos = (v: number) => 8 + ((v - s.min) / span) * 84;
            return (
              <div key={k} className="group">
                <div className="flex justify-between gap-3 text-sm">
                  <b>{t(`kinds.${k}`)}</b>
                  <span className="text-muted-foreground tabular-nums">
                    {t('typical')} <b className="text-foreground">{formatMoney(s.typical, p.currency)}</b>
                  </span>
                </div>
                <span className="relative mt-2.5 block h-2 rounded-full bg-muted">
                  <span
                    className="absolute inset-y-0 rounded-full bg-brand-200 transition-colors group-hover:bg-primary"
                    style={{ left: '8%', right: '8%' }}
                  />
                  <span
                    className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground ring-3 ring-card"
                    style={{ left: `${pos(s.typical)}%` }}
                  />
                </span>
                <span className="mt-1.5 flex justify-between text-caption text-muted-foreground tabular-nums">
                  <span>{formatMoney(s.min, p.currency)}</span>
                  <span>{formatMoney(s.max, p.currency)}</span>
                </span>
              </div>
            );
          })}
          {p && KINDS.every((k) => !p.kinds[k]) ? (
            <p className="text-body text-muted-foreground">{t('noPrices')}</p>
          ) : null}
        </div>
        <Button asChild variant="outline" className="mt-6 w-full">
          <Link href="/gyms">
            {t('compareAll')} <ArrowRight data-icon="inline-end" />
          </Link>
        </Button>
      </div>
      {/* phones: a sideways row to swipe; larger screens: a 2 × 2 grid */}
      <div className="-mx-4 -my-2 flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto px-4 py-2 after:w-1 after:shrink-0 after:content-[''] sm:mx-0 sm:my-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:py-0 sm:after:hidden">
        {cards.map((g, i) => (
          <div key={g.slug} className="w-[82%] shrink-0 snap-start sm:w-auto">
            <GymGridCard gym={g} closest={!!near && i === 0} inRow />
          </div>
        ))}
      </div>
    </div>
  );
}
