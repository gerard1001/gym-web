import { ArrowRight, Check, Clock, Mail, MapPin, MessageCircle, Navigation, Phone, Tag } from 'lucide-react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { accentFor } from '@/lib/brand-color';
import { cn } from '@/lib/utils';
import { formatDate, formatDayShort, formatMoney, formatPhone, formatTime, initials } from '@/lib/format';
import {
  type PublicGymDetail,
  type PublicPlan,
  type PublicPromotion,
  dateInTimezone,
  durationLabel,
} from '@/shared';

import { BranchesMap } from './branches-map';
import { Amenities, Events, Gallery, PostTeaser, Posts, SocialLinks, Team, Timetable } from './gym-extras';
import { type GymTab, GymTabs, JoinBar, TabLink } from './gym-tabs';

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
 * A listed gym's public page: a cover (or a banner in the gym's colour), then its sections as
 * tabs: overview, prices, classes, branches, coaches, news & events, photos. Empty ones hide.
 */
export function GymPage({ gym: g, promotions }: { gym: PublicGymDetail; promotions: PublicPromotion[] }) {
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
            more={g.plans.length > 3 ? more('prices', t('allPlans', { count: g.plans.length })) : null}
          >
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {g.plans.slice(0, 3).map((p) => (
                <li key={p.id}>
                  <TabLink
                    tab="prices"
                    className="flex h-full items-center gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/8 transition hover:-translate-y-0.5 hover:shadow-md sm:flex-col sm:items-start sm:gap-1"
                  >
                    <span className="min-w-0 flex-1 sm:flex-none">
                      <span className="block text-caption text-muted-foreground">
                        {durationLabel(p.durationValue, p.durationUnit)}
                      </span>
                      <span className="block truncate text-title">{p.name}</span>
                    </span>
                    <span className="shrink-0 text-title tabular-nums sm:mt-auto sm:pt-2 sm:text-h3">
                      {formatMoney(p.price, g.currency)}
                    </span>
                  </TabLink>
                </li>
              ))}
            </ul>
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
    <div className="space-y-4 rounded-3xl bg-card p-5 ring-1 ring-foreground/8">
      {g.openingHours ? (
        <div className="space-y-2">
          <p className="flex items-center gap-2 text-title">
            <Clock className="size-4 text-muted-foreground" /> {t('hours')}
          </p>
          <p className="text-body whitespace-pre-line tabular-nums">{g.openingHours}</p>
        </div>
      ) : null}
      <div className="space-y-2.5">
        <p className="text-title">{t('contact')}</p>
        <Button
          asChild
          className="h-11 w-full bg-[var(--gym-accent)] text-white hover:bg-[var(--gym-accent)] hover:opacity-90"
        >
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
    </div>
  );

  return (
    <div
      className="pb-24 lg:pb-0"
      // the gym's own colour when white text reads on it, else GymPin's tangerine
      style={{ '--gym-accent': accentFor(g.brandColor) } as React.CSSProperties}
    >
      <Cover gym={g} />
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <header className="flex flex-col gap-4 pb-6 lg:flex-row lg:items-end">
          {g.logoUrl ? (
            <Image
              src={g.logoUrl}
              alt={t('logoAlt', { name: g.name })}
              width={112}
              height={112}
              priority
              className="relative -mt-12 size-24 rounded-3xl bg-card object-cover ring-4 ring-background sm:-mt-16 sm:size-28"
            />
          ) : (
            <span className="relative -mt-12 grid size-24 shrink-0 place-items-center rounded-3xl bg-[var(--gym-accent)] text-h1 text-white ring-4 ring-background sm:-mt-16 sm:size-28">
              {initials(g.name)}
            </span>
          )}
          <div className="min-w-0 flex-1 space-y-1">
            <h1 className="text-h1 text-balance sm:text-display">{g.name}</h1>
            {g.tagline ? <p className="text-title font-normal text-muted-foreground">{g.tagline}</p> : null}
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body text-muted-foreground">
              {place ? (
                <span className="flex items-center gap-1.5">
                  <MapPin className="size-4 shrink-0" /> {place}
                </span>
              ) : null}
              {places.length > 1 ? <span>{t('branches', { count: places.length })}</span> : null}
              {cheapest !== null ? (
                <span className="font-semibold text-foreground">
                  {t('fromPrice', { price: formatMoney(cheapest, g.currency) })}
                </span>
              ) : null}
            </p>
          </div>
          {/* phones: three equal buttons; large screens: a row, the price button last */}
          <div className={cn('grid gap-2 lg:flex', located ? 'grid-cols-3' : 'grid-cols-2')}>
            <Button
              asChild
              variant="outline"
              className="h-12 flex-col gap-0.5 text-caption lg:h-11 lg:flex-row lg:gap-1.5 lg:text-body"
            >
              <a href={`tel:${g.phone}`}>
                <Phone /> {t('call')}
              </a>
            </Button>
            <Button
              asChild
              className="h-12 flex-col gap-0.5 bg-[var(--gym-accent)] text-caption text-white hover:bg-[var(--gym-accent)] hover:opacity-90 lg:h-11 lg:flex-row lg:gap-1.5 lg:text-body"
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
                <a href={directions(g.latitude!, g.longitude!)} target="_blank" rel="noreferrer">
                  <Navigation /> {t('directions')}
                </a>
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

      {cheapest !== null ? (
        <JoinBar caption={t('fromCaption')} price={formatMoney(cheapest, g.currency)} cta={t('seePlans')} />
      ) : null}
    </div>
  );
}

/** The cover photo; without one, a banner in the gym's colour (never an empty grey box). */
function Cover({ gym: g }: { gym: PublicGymDetail }) {
  if (g.coverUrl) {
    return (
      <div className="relative h-52 bg-muted sm:h-80">
        {/* eslint-disable-next-line @next/next/no-img-element -- resized WebP from the API */}
        <img src={g.coverUrl} alt="" className="size-full object-cover" />
        <div
          aria-hidden
          className="absolute inset-0 bg-linear-to-t from-background/70 via-transparent to-transparent"
        />
      </div>
    );
  }
  return (
    <div aria-hidden className="relative h-40 overflow-hidden bg-[var(--gym-accent)] sm:h-64">
      <svg className="absolute inset-0 size-full text-white opacity-15">
        <defs>
          <pattern
            id="gym-banner-dumbbells"
            width="72"
            height="72"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-20)"
          >
            <rect x="14" y="31" width="44" height="10" rx="3" fill="currentColor" />
            <rect x="8" y="22" width="10" height="28" rx="3" fill="currentColor" />
            <rect x="54" y="22" width="10" height="28" rx="3" fill="currentColor" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#gym-banner-dumbbells)" />
      </svg>
      <span className="absolute -top-10 right-2 text-[12rem] leading-none font-black tracking-tighter text-white/10 sm:-top-14 sm:text-[18rem]">
        {initials(g.name)}
      </span>
      <div className="absolute inset-0 bg-linear-to-t from-black/25 to-transparent" />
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
