import {
  ArrowRight,
  BarChart3,
  Bike,
  CalendarCheck,
  CreditCard,
  Dumbbell,
  Flame,
  Flower2,
  HeartPulse,
  ListChecks,
  LocateFixed,
  MapPin,
  Music,
  QrCode,
  Search,
  Smartphone,
  Swords,
  Users,
  Waves,
} from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import { Button } from '@/components/ui/button';
import { getFeaturedGyms, getPublicCities, getPublicStats } from '@/features/public/server';
import { formatMoney } from '@/lib/format';
import type { PublicGymListItem } from '@/shared';

import { GymCard } from '../_components/gym-card';

const FEATURES = [
  { key: 'members', icon: Users },
  { key: 'payments', icon: CreditCard },
  { key: 'checkin', icon: CalendarCheck },
  { key: 'reports', icon: BarChart3 },
] as const;

/** What people come to train; each opens the directory searched for it. */
const ACTIVITIES = [
  { key: 'strength', icon: Dumbbell },
  { key: 'cardio', icon: HeartPulse },
  { key: 'yoga', icon: Flower2 },
  { key: 'boxing', icon: Swords },
  { key: 'hiit', icon: Flame },
  { key: 'swimming', icon: Waves },
  { key: 'dance', icon: Music },
  { key: 'cycling', icon: Bike },
] as const;

const STEPS = [
  { key: 'find', icon: Search },
  { key: 'compare', icon: ListChecks },
  { key: 'join', icon: Smartphone },
] as const;

const search = (q: string) => `/gyms?q=${encodeURIComponent(q)}` as Route;

/** The public home: find a gym (search, near me, cities, activities), gyms on GymPin, how it works, the pitch to owners. */
export default async function HomePage() {
  const t = await getTranslations('site.home');
  const [stats, cities, featured] = await Promise.all([
    getPublicStats(),
    getPublicCities(),
    getFeaturedGyms(),
  ]);
  const gyms = featured?.items ?? [];

  return (
    <>
      <section className="relative isolate overflow-hidden bg-linear-to-b from-brand-950 via-brand-900 to-brand-800 text-white">
        <HeroBackdrop />
        <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 pt-32 pb-16 sm:px-6 sm:pt-40 sm:pb-24 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div className="space-y-7">
            <div className="space-y-5">
              <p className="overline text-pop-400 motion-safe:animate-rise">{t('eyebrow')}</p>
              <h1 className="text-hero text-balance [animation-delay:80ms] motion-safe:animate-rise">
                {t('title')}
              </h1>
              <p className="max-w-2xl text-h3 font-normal text-white/80 [animation-delay:160ms] motion-safe:animate-rise">
                {t('body')}
              </p>
            </div>
            {/* a plain GET form: works before any JavaScript loads */}
            {/* phones: the box full width, Search and Near me side by side under it */}
            <form
              action="/gyms"
              className="grid max-w-3xl grid-cols-2 gap-2 [animation-delay:240ms] motion-safe:animate-rise sm:flex"
            >
              <label className="col-span-2 flex h-14 min-w-0 items-center gap-3 rounded-xl bg-white px-4 text-foreground shadow-lg shadow-black/10 focus-within:ring-3 focus-within:ring-pop-400/60 sm:flex-1">
                <Search className="size-5 shrink-0 text-muted-foreground" />
                <span className="sr-only">{t('searchLabel')}</span>
                <input
                  name="q"
                  type="search"
                  placeholder={t('searchPlaceholder')}
                  className="h-full w-full min-w-0 bg-transparent text-title font-normal outline-none placeholder:text-muted-foreground"
                />
              </label>
              <Button type="submit" size="lg" variant="pop" className="h-12 sm:h-14 sm:px-6">
                {t('search')}
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 border-white/30 bg-white/5 text-white hover:bg-white/10 hover:text-white sm:h-14"
              >
                <Link href="/gyms?near=me">
                  <LocateFixed data-icon="inline-start" /> {t('nearMe')}
                </Link>
              </Button>
            </form>
            {cities?.length ? (
              <ul className="-mx-4 scroll-row flex gap-2 px-4 [animation-delay:320ms] motion-safe:animate-rise sm:mx-0 sm:flex-wrap sm:px-0">
                {cities.slice(0, 6).map((c) => (
                  <li key={c.city} className="shrink-0">
                    <Link
                      href={`/gyms?city=${encodeURIComponent(c.city)}` as Route}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-caption font-semibold text-white ring-1 ring-white/15 hover:bg-white/15 pointer-coarse:h-11"
                    >
                      <MapPin className="size-3.5 text-pop-400" /> {c.city}
                      <span className="text-white/60 tabular-nums">{c.gyms}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
            {stats && stats.listedGyms > 0 ? (
              <p className="text-title font-semibold text-white/75">
                {t('stats', { gyms: stats.listedGyms, cities: stats.cities })}
              </p>
            ) : null}
          </div>
          <HeroCards gym={gyms.find((g) => g.priceFrom !== null) ?? gyms[0]} />
        </div>
      </section>

      <ActivityTicker labels={ACTIVITIES.map((a) => t(`activities.${a.key}`))} />

      <section className="mx-auto max-w-6xl space-y-5 px-4 pt-14 sm:px-6 sm:pt-20">
        <div className="reveal space-y-1">
          <p className="overline text-link">{t('trainEyebrow')}</p>
          <h2 className="text-h1 text-balance">{t('trainTitle')}</h2>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {ACTIVITIES.map(({ key, icon: Icon }) => (
            <li key={key} className="reveal">
              <Link
                href={search(t(`activities.${key}`))}
                className="group flex h-full items-center gap-2.5 rounded-2xl bg-card p-3 ring-1 ring-foreground/8 transition hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:gap-3 sm:p-4"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground transition-colors group-hover:bg-pop group-hover:text-pop-foreground sm:size-11">
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0 truncate text-body font-bold sm:text-title">
                  {t(`activities.${key}`)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {gyms.length ? (
        <section className="mx-auto max-w-6xl space-y-5 px-4 pt-14 sm:px-6 sm:pt-20">
          <div className="flex reveal items-end justify-between gap-3">
            <div className="space-y-1">
              <p className="overline text-link">{t('featuredEyebrow')}</p>
              <h2 className="text-h1 text-balance">{t('featuredTitle')}</h2>
            </div>
            <Button asChild variant="ghost" className="shrink-0">
              <Link href="/gyms">
                {t('seeAll')} <ArrowRight data-icon="inline-end" />
              </Link>
            </Button>
          </div>
          {/* phones: a row to swipe through; larger screens: a grid */}
          <ul className="-mx-4 scroll-row flex snap-x snap-mandatory gap-3 px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-3">
            {gyms.map((g) => (
              <li key={g.slug} className="w-[82%] shrink-0 reveal snap-start sm:w-auto">
                <GymCard gym={g} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mx-auto max-w-6xl space-y-6 px-4 pt-14 sm:px-6 sm:pt-20">
        <h2 className="reveal text-h1 text-balance">{t('howTitle')}</h2>
        <ol className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {STEPS.map(({ key, icon: Icon }, i) => (
            <li
              key={key}
              className="relative flex reveal gap-4 rounded-3xl bg-card p-4 ring-1 ring-foreground/8 sm:block sm:space-y-3 sm:p-6"
            >
              <span className="flex shrink-0 items-center gap-3">
                <span className="grid size-11 place-items-center rounded-2xl bg-brand-950 text-pop-400 sm:size-12">
                  <Icon className="size-5 sm:size-6" />
                </span>
                <span className="hidden text-display text-foreground/10 tabular-nums sm:inline" aria-hidden>
                  {i + 1}
                </span>
              </span>
              <span className="block min-w-0 space-y-1 sm:space-y-3">
                <span className="block text-title sm:text-h3">
                  <span className="text-muted-foreground sm:hidden">{i + 1}. </span>
                  {t(`how.${key}.title`)}
                </span>
                <span className="block text-body text-muted-foreground">{t(`how.${key}.body`)}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section id="for-gyms" className="mx-auto max-w-6xl scroll-mt-20 py-14 sm:px-6 sm:py-20">
        <div className="relative isolate grid reveal grid-cols-1 gap-8 overflow-hidden bg-brand-950 px-4 py-10 text-white sm:rounded-3xl sm:p-10 lg:grid-cols-[1fr_1.4fr]">
          <div
            aria-hidden
            className="absolute -top-24 -right-24 -z-10 size-80 rounded-full bg-pop-400/20 blur-3xl"
          />
          <div className="space-y-4">
            <p className="overline text-pop-400">{t('owners.eyebrow')}</p>
            <h2 className="text-h1 text-balance">{t('owners.title')}</h2>
            <p className="text-body text-white/75">{t('owners.body')}</p>
            <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
              <Button asChild size="lg" variant="pop" className="h-12 sm:h-10">
                <Link href="/register">{t('owners.cta')}</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white sm:h-10"
              >
                <Link href="/contact?topic=GYM_SIGNUP">{t('owners.talk')}</Link>
              </Button>
            </div>
            <p className="flex items-center gap-2 text-caption text-white/65">
              <Smartphone className="size-4" /> {t('owners.phones')}
            </p>
          </div>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {FEATURES.map(({ key, icon: Icon }) => (
              <li
                key={key}
                className="flex gap-3 rounded-2xl bg-white/6 p-4 ring-1 ring-white/10 sm:block sm:space-y-2"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-pop-400 text-brand-950">
                  <Icon className="size-5" />
                </span>
                <span className="block min-w-0 space-y-1 sm:space-y-2">
                  <span className="block text-title">{t(`owners.features.${key}.title`)}</span>
                  <span className="block text-body text-white/70">{t(`owners.features.${key}.body`)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

/**
 * Large screens: three small cards floating beside the search, showing what a visitor gets.
 * The first is a real gym on GymPin when there is one. Decoration: hidden from screen readers.
 */
async function HeroCards({ gym }: { gym?: PublicGymListItem }) {
  const t = await getTranslations('site.home.cards');
  const place = gym ? [gym.sector, gym.district, gym.city].filter(Boolean).join(', ') : '';
  return (
    <div aria-hidden className="relative hidden h-[26rem] lg:block">
      <div className="absolute top-2 left-4 w-72 rounded-2xl bg-white p-4 text-foreground shadow-2xl shadow-black/30 motion-safe:animate-float">
        <p className="overline text-link">{t('gymLabel')}</p>
        <p className="mt-1 truncate text-title">{gym?.name ?? t('gymSample')}</p>
        <p className="truncate text-caption text-muted-foreground">{place || t('placeSample')}</p>
        <p className="mt-3 flex items-center justify-between text-caption font-semibold">
          <span>
            {gym?.priceFrom != null
              ? t('from', { price: formatMoney(gym.priceFrom, gym.currency) })
              : t('plansOnline')}
          </span>
          <span className="rounded-full bg-success-soft px-2 py-0.5 text-success-soft-foreground">
            {t('pricesShown')}
          </span>
        </p>
      </div>
      <div className="absolute top-36 right-0 w-64 rounded-2xl bg-pop-400 p-4 text-brand-950 shadow-2xl shadow-black/30 [animation-delay:-2.5s] motion-safe:animate-float">
        <p className="flex items-center gap-2 text-title">
          <Smartphone className="size-5" /> {t('momoTitle')}
        </p>
        <p className="mt-1 text-caption">{t('momoBody')}</p>
      </div>
      <div className="absolute bottom-4 left-12 flex w-72 items-center gap-3 rounded-2xl bg-brand-800 p-4 text-white shadow-2xl ring-1 shadow-black/30 ring-white/10 [animation-delay:-5s] motion-safe:animate-float">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white text-brand-950">
          <QrCode className="size-7" />
        </span>
        <span>
          <span className="block text-title">{t('qrTitle')}</span>
          <span className="block text-caption text-white/70">{t('qrBody')}</span>
        </span>
      </div>
    </div>
  );
}

/** A tangerine band of activities sliding past. Decoration: the tiles below are the real links. */
function ActivityTicker({ labels }: { labels: string[] }) {
  const row = (
    <ul className="flex shrink-0 items-center gap-8 pr-8">
      {labels.map((l) => (
        <li key={l} className="flex items-center gap-8 text-h3 font-extrabold whitespace-nowrap">
          {l}
          <span className="size-2 rounded-full bg-brand-950/40" />
        </li>
      ))}
    </ul>
  );
  return (
    <div aria-hidden className="overflow-hidden bg-pop-400 py-3 text-brand-950">
      <div className="flex w-max motion-safe:animate-marquee">
        {row}
        {row}
        {row}
        {row}
      </div>
    </div>
  );
}

/**
 * Decoration only: a soft gold glow, a dot grid fading out of the top-right corner and faint
 * grid lines in the bottom-left. Colours come from the palette tokens.
 */
function HeroBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <div className="absolute -top-40 right-[-10%] size-[36rem] rounded-full bg-pop-400/15 blur-3xl" />
      <div className="absolute -bottom-48 -left-32 size-[30rem] rounded-full bg-brand-500/20 blur-3xl" />
      <div
        className="absolute top-0 right-0 h-80 w-[28rem] max-w-full opacity-40"
        style={{
          backgroundImage: 'radial-gradient(var(--color-white) 1.2px, transparent 1.2px)',
          backgroundSize: '18px 18px',
          maskImage: 'radial-gradient(ellipse at top right, black 10%, transparent 70%)',
        }}
      />
      <div
        className="absolute bottom-0 left-0 h-72 w-[32rem] max-w-full opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(var(--color-white) 1px, transparent 1px), linear-gradient(90deg, var(--color-white) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          maskImage: 'radial-gradient(ellipse at bottom left, black 0%, transparent 70%)',
        }}
      />
    </div>
  );
}
