import {
  ArrowRight,
  Check,
  Clock,
  Images,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Tag,
} from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { useTranslations } from 'next-intl';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { formatDate, formatDayShort, formatMoney, formatPhone, formatTime, initials } from '@/lib/format';
import {
  type PublicGymDetail,
  type PublicPlan,
  type PublicPromotion,
  dateInTimezone,
  durationLabel,
} from '@/shared';

import { OpenStatus } from '../../../_components/open-status';
import { BranchesMap } from './branches-map';
import { DistanceFromYou } from './distance-from-you';
import { Amenities, Events, Gallery, PostTeaser, Posts, SocialLinks, Team, Timetable } from './gym-extras';
import { type GymTab, GymTabs, JoinBar, TabLink } from './gym-tabs';
import { HoursTable } from './hours-table';
import { ReportGym } from './report-gym';

const TZ = 'Africa/Kigali';

const directions = (lat: number, lng: number) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

type Place = {
  id: string;
  name: string;
  address: string | null;
  district: string | null;
  phone: string | null;
  latitude: number | null;
  longitude: number | null;
};

/**
 * A listed gym's public page, calm like the rest of the site: its photos (when it has some), then
 * name, distance from the visitor, open now and price; its sections as tabs (overview, prices,
 * classes, branches, coaches, news & events, photos; empty ones hide) beside a column with the
 * join box, opening hours, where it is and how to reach it.
 */
export function GymPage({
  gym: g,
  promotions,
  preview = false,
}: {
  gym: PublicGymDetail;
  promotions: PublicPromotion[];
  /** GymPin's review of a gym not yet in the directory: no join bar, no report link, signed image links. */
  preview?: boolean;
}) {
  const t = useTranslations('site.gym');
  const place = [g.address, g.sector, g.district, g.city].filter(Boolean).join(', ');
  const located = g.latitude !== null && g.longitude !== null;
  // their WhatsApp number if they gave one, else the gym phone (in Rwanda it's almost always on WhatsApp)
  const whatsapp = `https://wa.me/${(g.socialLinks.whatsapp ?? g.phone).replace(/\D/g, '')}?text=${encodeURIComponent(
    t('whatsappText', { gym: g.name }),
  )}`;
  // the gym's own address first, then its other branches (the first branch is usually the same place)
  const places: Place[] = g.branches.length
    ? g.branches.map((b) => ({ ...b }))
    : [
        {
          id: 'main',
          name: g.name,
          address: g.address,
          district: g.district,
          phone: g.phone,
          latitude: g.latitude,
          longitude: g.longitude,
        },
      ];
  // branches without a map pin fall back to the gym's own pin (one-branch gyms often set only that)
  const pinned = places.filter((p) => p.latitude !== null && p.longitude !== null);
  const mapped: Place[] =
    pinned.length || !located ? pinned : [{ ...places[0]!, latitude: g.latitude, longitude: g.longitude }];
  const pricesShown = g.showPrices && g.plans.length > 0;
  const cheapest = pricesShown ? Math.min(...g.plans.map((p) => p.price)) : null;
  // the main branch carries the open status and the weekly hours
  const main = g.branches[0] ?? null;
  const monthly = pricesShown
    ? (g.plans
        .filter(
          (p) =>
            (p.durationUnit === 'MONTH' && p.durationValue === 1) ||
            (p.durationUnit === 'DAY' && p.durationValue === 30),
        )
        .sort((a, b) => a.price - b.price)[0] ?? null)
    : null;
  const dayPass = pricesShown
    ? (g.plans
        .filter((p) => p.durationUnit === 'DAY' && p.durationValue === 1)
        .sort((a, b) => a.price - b.price)[0] ?? null)
    : null;

  const tabs: GymTab[] = [
    { id: 'overview', label: t('tabs.overview') },
    ...(g.plans.length || !g.showPrices || promotions.length
      ? [{ id: 'prices', label: t('tabs.prices'), count: g.plans.length || undefined }]
      : []),
    ...(g.timetable.length ? [{ id: 'classes', label: t('tabs.classes'), count: g.timetable.length }] : []),
    ...(places.length > 1 || mapped.length
      ? [
          {
            id: 'branches',
            label: places.length > 1 ? t('tabs.branches') : t('tabs.location'),
            count: places.length > 1 ? places.length : undefined,
          },
        ]
      : []),
    ...(g.trainers.length ? [{ id: 'coaches', label: t('tabs.coaches'), count: g.trainers.length }] : []),
    ...(g.posts.length || g.events.length
      ? [{ id: 'news', label: t('tabs.news'), count: g.postsTotal + g.events.length || undefined }]
      : []),
    ...(g.gallery.length ? [{ id: 'photos', label: t('tabs.photos'), count: g.gallery.length }] : []),
  ];
  const has = (id: string) => tabs.some((x) => x.id === id);
  const more = (tab: string, label: string) =>
    has(tab) ? (
      <TabLink
        tab={tab}
        className="inline-flex items-center gap-1 text-body font-bold text-link hover:underline"
      >
        {label} <ArrowRight className="size-4" />
      </TabLink>
    ) : null;

  const branchesBlock = (
    <div className="space-y-4">
      {mapped.length ? (
        <BranchesMap
          places={mapped.map((m) => ({
            id: m.id,
            latitude: m.latitude!,
            longitude: m.longitude!,
            title: m.name,
            subtitle: m.address,
            href: directions(m.latitude!, m.longitude!),
          }))}
          label={t('where')}
          linkLabel={t('directions')}
        />
      ) : null}
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {places
          .map((p) => mapped.find((m) => m.id === p.id) ?? p)
          .map((b) => (
            <li key={b.id} className="flex flex-col gap-2 rounded-2xl bg-card p-4 ring-1 ring-foreground/8">
              <p className="text-title">{b.name}</p>
              {b.address || b.district ? (
                <p className="flex items-start gap-1.5 text-body text-muted-foreground">
                  <MapPin className="mt-0.5 size-4 shrink-0" />{' '}
                  {[b.address, b.district].filter(Boolean).join(', ')}
                </p>
              ) : null}
              <div className="mt-auto flex flex-wrap gap-2 pt-1">
                {b.latitude !== null && b.longitude !== null ? (
                  <Button asChild variant="outline" size="sm">
                    <a href={directions(b.latitude, b.longitude)} target="_blank" rel="noreferrer">
                      <Navigation data-icon="inline-start" /> {t('directions')}
                    </a>
                  </Button>
                ) : null}
                {b.phone ? (
                  <Button asChild variant="ghost" size="sm">
                    <a href={`tel:${b.phone}`}>
                      <Phone data-icon="inline-start" /> {formatPhone(b.phone)}
                    </a>
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
      </ul>
    </div>
  );

  const panels: Record<string, React.ReactNode> = {
    overview: (
      <div className="space-y-10">
        {g.description ? (
          <Block title={t('about')}>
            <p className="text-body whitespace-pre-line">{g.description}</p>
          </Block>
        ) : null}
        <Amenities gym={g} />
        <Offers promotions={promotions} />
        {pricesShown ? (
          <Block
            title={t('plans')}
            more={g.plans.length > 4 ? more('prices', t('allPlans', { count: g.plans.length })) : null}
          >
            <PlansTable gym={g} limit={4} />
          </Block>
        ) : null}
        {g.timetable.length ? (
          <Block title={t('classes')} more={more('classes', t('fullTimetable'))}>
            <ul className="divide-y overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/8">
              {g.timetable.slice(0, 4).map((s) => (
                <li
                  key={`${s.className}-${s.startsAt}`}
                  className="flex items-center gap-3 px-4 py-3 text-body"
                >
                  <span
                    className="h-8 w-1 shrink-0 rounded-full"
                    style={{ background: s.color ?? 'var(--gym-accent)' }}
                    aria-hidden
                  />
                  <span className="w-24 shrink-0 font-semibold tabular-nums">
                    {formatDayShort(dateInTimezone(new Date(s.startsAt), TZ))} {formatTime(s.startsAt, TZ)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{s.className}</span>
                    <span className="block truncate text-caption text-muted-foreground">
                      {[s.trainerName, s.branchName].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </Block>
        ) : null}
        {places.length > 1 ? (
          <Block title={t('branches', { count: places.length })} more={more('branches', t('branchesAndMap'))}>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {places.map((b) => (
                <li key={b.id}>
                  <TabLink
                    tab="branches"
                    className="block h-full space-y-1 rounded-2xl bg-card p-4 ring-1 ring-foreground/8 transition hover:shadow-md"
                  >
                    <span className="block text-title">{b.name}</span>
                    <span className="block text-body text-muted-foreground">
                      {[b.address, b.district].filter(Boolean).join(', ')}
                    </span>
                  </TabLink>
                </li>
              ))}
            </ul>
          </Block>
        ) : null}
        {g.posts.length ? (
          <Block title={t('news')} more={more('news', t('allNews'))}>
            <div className="space-y-3">
              {g.posts.slice(0, 2).map((p) => (
                <PostTeaser key={p.id} post={p} slug={g.slug} />
              ))}
            </div>
          </Block>
        ) : null}
      </div>
    ),
    prices: (
      <div className="space-y-8">
        <Offers promotions={promotions} />
        <Plans gym={g} />
      </div>
    ),
    classes: <Timetable gym={g} />,
    branches: branchesBlock,
    coaches: <Team gym={g} />,
    news: (
      <div className="space-y-8">
        <Events gym={g} />
        <Posts gym={g} />
      </div>
    ),
    photos: <Gallery gym={g} />,
  };

  const aside = (
    <>
      {cheapest !== null ? (
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <p className="text-caption text-muted-foreground">
            {monthly ? t('monthlyFrom') : t('fromCaption')}
          </p>
          <p className="mt-1 font-heading text-h1 font-extrabold tabular-nums">
            {formatMoney(monthly?.price ?? cheapest, g.currency)}
          </p>
          <Button asChild className="mt-4 h-11 w-full">
            <TabLink tab="prices">{t('join')}</TabLink>
          </Button>
          {dayPass ? (
            <Button asChild variant="outline" className="mt-2 h-11 w-full">
              <TabLink tab="prices">
                {t('dayPassFor', { price: formatMoney(dayPass.price, g.currency) })}
              </TabLink>
            </Button>
          ) : null}
          <p className="mt-3 text-center text-caption text-muted-foreground">{t('payWith')}</p>
        </div>
      ) : null}

      {main?.hours.length || g.openingHours ? (
        <div className="rounded-2xl border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-title">
              <Clock className="size-4 text-muted-foreground" aria-hidden /> {t('hours')}
            </p>
            {main ? <OpenStatus status={main} /> : null}
          </div>
          <div className="mt-2">
            {main?.hours.length ? (
              <HoursTable hours={main.hours} />
            ) : (
              <p className="text-body whitespace-pre-line tabular-nums">{g.openingHours}</p>
            )}
          </div>
        </div>
      ) : null}

      {mapped.length || place ? (
        <div className="overflow-hidden rounded-2xl border bg-card">
          {mapped.length ? (
            <BranchesMap
              className="h-44 rounded-none ring-0"
              places={mapped.slice(0, 1).map((m) => ({
                id: m.id,
                latitude: m.latitude!,
                longitude: m.longitude!,
                title: m.name,
                subtitle: m.address,
                href: directions(m.latitude!, m.longitude!),
              }))}
              label={t('where')}
              linkLabel={t('directions')}
            />
          ) : null}
          <div className="space-y-2 p-5">
            <p className="text-title">{places.length > 1 ? places[0]!.name : t('where')}</p>
            {place ? <p className="text-body text-muted-foreground">{place}</p> : null}
            <DistanceFromYou latitude={g.latitude} longitude={g.longitude} className="text-sm" />
            {located ? (
              <Button asChild variant="outline" className="mt-2 h-10 w-full">
                <Link href={`/map?gym=${g.slug}` as Route}>
                  <Navigation data-icon="inline-start" /> {t('directions')}
                </Link>
              </Button>
            ) : null}
            {places.length > 1 ? (
              <div className="border-t pt-2">
                {places.slice(1, 4).map((b) => (
                  <TabLink
                    key={b.id}
                    tab="branches"
                    className="flex justify-between gap-3 py-1.5 text-sm hover:text-link"
                  >
                    <span className="truncate">{b.name}</span>
                    <span className="text-muted-foreground">{b.district}</span>
                  </TabLink>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="space-y-2.5 rounded-2xl border bg-card p-5">
        <p className="text-title">{t('contact')}</p>
        <Button asChild variant="outline" className="h-11 w-full">
          <a href={whatsapp} target="_blank" rel="noreferrer">
            <MessageCircle data-icon="inline-start" /> {t('whatsappChat')}
          </a>
        </Button>
        <Button asChild variant="outline" className="h-11 w-full">
          <a href={`tel:${g.phone}`}>
            <Phone data-icon="inline-start" /> {formatPhone(g.phone)}
          </a>
        </Button>
        <a
          href={`mailto:${g.email}`}
          className="flex items-center gap-2 pt-1 text-body break-all hover:text-link"
        >
          <Mail className="size-4 shrink-0 text-muted-foreground" /> {g.email}
        </a>
        <SocialLinks gym={g} />
      </div>
      {preview ? null : (
        <div className="px-1">
          <ReportGym slug={g.slug} />
        </div>
      )}
    </>
  );

  return (
    <div
      className="pb-24 lg:pb-0"
      // small touches (icons, class colours) use the theme's accent, like the rest of the site
      style={{ '--gym-accent': 'var(--color-primary)' } as React.CSSProperties}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <nav
          aria-label={t('breadcrumb')}
          className="flex gap-2 pt-5 text-caption text-muted-foreground sm:pt-6"
        >
          <Link href="/gyms" className="hover:text-foreground">
            {t('gyms')}
          </Link>
          {g.city ? (
            <>
              <span aria-hidden>/</span>
              <Link href={`/gyms?city=${encodeURIComponent(g.city)}`} className="hover:text-foreground">
                {g.city}
              </Link>
            </>
          ) : null}
          <span aria-hidden>/</span>
          <span className="truncate text-foreground">{g.name}</span>
        </nav>

        <Photos gym={g} hasTab={has('photos')} />

        <header className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 gap-y-4 pt-6 pb-2 lg:flex lg:items-center">
          {g.logoUrl ? (
            <Image
              src={g.logoUrl}
              alt={t('logoAlt', { name: g.name })}
              width={64}
              height={64}
              priority
              // the review preview's links are signed (query string), which the image optimiser refuses
              unoptimized={preview}
              className="size-14 shrink-0 rounded-2xl border bg-card object-cover sm:size-16"
            />
          ) : (
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-foreground font-heading text-h3 font-extrabold text-background sm:size-16">
              {initials(g.name)}
            </span>
          )}
          <div className="min-w-0 flex-1 space-y-1.5">
            <h1 className="font-heading text-h1 font-extrabold sm:text-[2.25rem] sm:leading-tight">
              {g.name}
            </h1>
            {g.tagline ? <p className="text-body text-muted-foreground">{g.tagline}</p> : null}
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body text-muted-foreground">
              <DistanceFromYou latitude={g.latitude} longitude={g.longitude} />
              {place ? (
                <span className="flex items-center gap-1.5">
                  <MapPin className="size-4 shrink-0" aria-hidden /> {place}
                </span>
              ) : null}
              {main ? <OpenStatus status={main} className="text-body" /> : null}
              {places.length > 1 ? <span>{t('branches', { count: places.length })}</span> : null}
              {cheapest !== null ? (
                <span>
                  {t.rich('fromPriceRich', {
                    price: formatMoney(cheapest, g.currency),
                    b: (c) => <b className="font-semibold text-foreground tabular-nums">{c}</b>,
                  })}
                </span>
              ) : null}
            </p>
          </div>
          {/* phones: equal buttons in a row (joining is in the bar at the bottom); large: a row with Join last */}
          <div className={cn('col-span-2 grid gap-2 lg:flex', located ? 'grid-cols-3' : 'grid-cols-2')}>
            <Button
              asChild
              variant="outline"
              className="h-12 flex-col gap-0.5 text-caption lg:h-11 lg:flex-row lg:gap-1.5 lg:text-body"
            >
              <a href={whatsapp} target="_blank" rel="noreferrer">
                <MessageCircle /> {t('whatsapp')}
              </a>
            </Button>
            {located ? (
              <Button
                asChild
                variant="outline"
                className="h-12 flex-col gap-0.5 text-caption lg:h-11 lg:flex-row lg:gap-1.5 lg:text-body"
              >
                <Link href={`/map?gym=${g.slug}` as Route}>
                  <Navigation /> {t('directions')}
                </Link>
              </Button>
            ) : null}
            <Button asChild variant="outline" className="h-12 flex-col gap-0.5 text-caption lg:hidden">
              <a href={`tel:${g.phone}`}>
                <Phone /> {t('call')}
              </a>
            </Button>
            {cheapest !== null ? (
              <Button asChild className="h-11 max-lg:hidden">
                <TabLink tab="prices">{t('join')}</TabLink>
              </Button>
            ) : null}
          </div>
        </header>

        <GymTabs
          tabs={tabs}
          panels={panels}
          aside={aside}
          wide={['branches', 'photos']}
          label={t('sections')}
        />
        <div className="hidden h-16 lg:block" />
      </div>

      {cheapest !== null && !preview ? (
        <JoinBar caption={t('fromCaption')} price={formatMoney(cheapest, g.currency)} cta={t('seePlans')} />
      ) : null}
    </div>
  );
}

/**
 * The gym's photos at the top: one large and up to four small (large screens), one on phones with
 * how many there are. No photos: nothing here, the name comes first.
 */
function Photos({ gym: g, hasTab }: { gym: PublicGymDetail; hasTab: boolean }) {
  const t = useTranslations('site.gym');
  const urls = [...new Set([g.coverUrl, ...g.gallery.map((p) => p.url)].filter((u): u is string => !!u))];
  if (!urls.length) return null;
  const [first, ...rest] = urls;
  const thumbs = rest.slice(0, 4);
  return (
    <div className="relative mt-4 grid h-56 grid-cols-1 gap-2 overflow-hidden rounded-2xl sm:h-80 sm:grid-cols-4 sm:grid-rows-2">
      {/* eslint-disable-next-line @next/next/no-img-element -- resized WebP from the API */}
      <img
        src={first}
        alt=""
        className={cn(
          'size-full object-cover',
          thumbs.length ? 'sm:col-span-2 sm:row-span-2' : 'sm:col-span-4 sm:row-span-2',
        )}
      />
      {thumbs.map((u, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- resized WebP from the API
        <img
          key={u}
          src={u}
          alt=""
          className={cn(
            'size-full object-cover max-sm:hidden',
            thumbs.length < 4 && i === thumbs.length - 1 && 'sm:col-span-2',
            thumbs.length === 1 && 'sm:row-span-2',
          )}
        />
      ))}
      {hasTab && g.gallery.length > 1 ? (
        <Button asChild variant="outline" size="sm" className="absolute right-3 bottom-3 bg-card shadow-md">
          <TabLink tab="photos">
            <Images data-icon="inline-start" /> {t('allPhotos', { count: g.gallery.length })}
          </TabLink>
        </Button>
      ) : null}
    </div>
  );
}

/** Plans as rows people compare at a glance: name and length, what's included, price. */
function PlansTable({ gym: g, limit }: { gym: PublicGymDetail; limit?: number }) {
  const plans = [...g.plans].sort((a, b) => a.price - b.price).slice(0, limit);
  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      {plans.map((p) => (
        <TabLink
          key={p.id}
          tab="prices"
          className="flex items-center gap-4 border-b px-4 py-3.5 transition-colors last:border-b-0 hover:bg-muted/40 sm:px-5"
        >
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{p.name}</span>
            <span className="block truncate text-caption text-muted-foreground">
              {[durationLabel(p.durationValue, p.durationUnit), p.benefits.slice(0, 2).join(', ')]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </span>
          <b className="shrink-0 tabular-nums">{formatMoney(p.price, g.currency)}</b>
          <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        </TabLink>
      ))}
    </div>
  );
}

function Block({
  title,
  more,
  children,
}: {
  title: string;
  more?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-h2">{title}</h2>
        {more}
      </div>
      {children}
    </section>
  );
}

function Offers({ promotions }: { promotions: PublicPromotion[] }) {
  const t = useTranslations('site.gym');
  if (!promotions.length) return null;
  return (
    <Block title={t('offers')}>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {promotions.map((p) => (
          <li
            key={p.name}
            className="space-y-1.5 rounded-2xl bg-pop-100 p-4 text-pop-900 ring-1 ring-pop-300 dark:bg-pop-950 dark:text-pop-100 dark:ring-pop-800"
          >
            <p className="flex items-center gap-2 font-bold">
              <Tag className="size-4" /> {p.offer} · {p.name}
            </p>
            {p.description ? <p className="text-body">{p.description}</p> : null}
            <p className="text-caption opacity-80">
              {[
                p.plans.length ? t('offerOn', { plans: p.plans.join(', ') }) : null,
                p.code ? t('offerCode', { code: p.code }) : null,
                p.validUntil ? t('offerUntil', { date: formatDate(p.validUntil) }) : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </li>
        ))}
      </ul>
    </Block>
  );
}

/** Every public plan with its options, benefits and rules. */
function Plans({ gym: g }: { gym: PublicGymDetail }) {
  const t = useTranslations('site.gym');
  return (
    <Block title={t('plans')}>
      {!g.showPrices ? (
        <p className="rounded-2xl bg-card p-4 text-body text-muted-foreground ring-1 ring-foreground/8">
          {t('pricesHidden')}
        </p>
      ) : !g.plans.length ? (
        <p className="text-body text-muted-foreground">{t('noPlans')}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {g.plans.map((p) => (
            <PlanCard key={p.id} plan={p} currency={g.currency} />
          ))}
        </ul>
      )}
    </Block>
  );
}

function PlanCard({ plan: p, currency }: { plan: PublicPlan; currency: string }) {
  const t = useTranslations('site.gym');
  return (
    <li className="flex flex-col gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/8">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-title">{p.name}</p>
          <p className="text-caption text-muted-foreground">
            {durationLabel(p.durationValue, p.durationUnit)}
          </p>
        </div>
        <p className="text-h3 tabular-nums">{formatMoney(p.price, currency)}</p>
      </div>
      {p.description ? <p className="text-body text-muted-foreground">{p.description}</p> : null}
      {p.benefits.length ? (
        <ul className="space-y-1 text-body">
          {p.benefits.map((b) => (
            <li key={b} className="flex items-start gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-success" /> {b}
            </li>
          ))}
        </ul>
      ) : null}
      {p.options.length > 1 ? (
        <ul className="mt-auto divide-y overflow-hidden rounded-xl border text-caption">
          {p.options.map((o) => (
            <li key={o.id} className="flex items-center justify-between gap-2 px-3 py-2">
              <span className="font-semibold">{o.label}</span>
              <span className="flex items-center gap-2 tabular-nums">
                {o.onSale ? (
                  <>
                    <span className="text-muted-foreground line-through">
                      {formatMoney(o.basePrice, currency)}
                    </span>
                    <Badge variant="warning">{t('sale')}</Badge>
                  </>
                ) : null}
                <span className="font-bold">{formatMoney(o.price, currency)}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {p.restrictions ? <p className="text-caption text-muted-foreground">{p.restrictions}</p> : null}
    </li>
  );
}
