import {
  BarChart3,
  CalendarCheck,
  CreditCard,
  LocateFixed,
  MapPin,
  Search,
  Smartphone,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import { Button } from '@/components/ui/button';
import { getFeaturedGyms, getPublicCities, getPublicStats } from '@/features/public/server';

import { GymCard } from '../_components/gym-card';

const FEATURES = [
  { key: 'members', icon: Users },
  { key: 'payments', icon: CreditCard },
  { key: 'checkin', icon: CalendarCheck },
  { key: 'reports', icon: BarChart3 },
] as const;

/** The public home: find a gym (search, near me, cities), featured gyms, and the pitch to gym owners. */
export default async function HomePage() {
  const t = await getTranslations('site.home');
  const [stats, cities, featured] = await Promise.all([
    getPublicStats(),
    getPublicCities(),
    getFeaturedGyms(),
  ]);

  return (
    <>
      <section className="relative isolate overflow-hidden bg-linear-to-b from-brand-950 via-brand-900 to-brand-800 text-white">
        <HeroBackdrop />
        <div className="relative mx-auto max-w-6xl space-y-9 px-4 pt-36 pb-20 sm:px-6 sm:pt-44 sm:pb-28">
          <div className="max-w-3xl space-y-5">
            <p className="overline text-pop-400">{t('eyebrow')}</p>
            <h1 className="text-hero text-balance">{t('title')}</h1>
            <p className="max-w-2xl text-h3 font-normal text-white/80">{t('body')}</p>
          </div>
          {/* a plain GET form: works before any JavaScript loads */}
          {/* phones: the box full width, Search and Near me side by side under it */}
          <form action="/gyms" className="grid max-w-3xl grid-cols-2 gap-2 sm:flex">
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
          {stats && stats.listedGyms > 0 ? (
            <p className="text-title font-semibold text-white/75">
              {t('stats', { gyms: stats.listedGyms, cities: stats.cities })}
            </p>
          ) : null}
        </div>
      </section>

      {cities?.length ? (
        <section className="mx-auto max-w-6xl space-y-3 px-4 pt-12 sm:px-6">
          <h2 className="text-h3">{t('citiesTitle')}</h2>
          <div className="flex flex-wrap gap-2">
            {cities.map((c) => (
              <Button key={c.city} asChild variant="outline" size="sm" className="rounded-full">
                <Link href={`/gyms?city=${encodeURIComponent(c.city)}`}>
                  <MapPin data-icon="inline-start" /> {c.city}
                  <span className="text-muted-foreground tabular-nums">{c.gyms}</span>
                </Link>
              </Button>
            ))}
          </div>
        </section>
      ) : null}

      {featured?.items.length ? (
        <section className="mx-auto max-w-6xl space-y-4 px-4 pt-12 sm:px-6">
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-h2">{t('featuredTitle')}</h2>
            <Button asChild variant="ghost">
              <Link href="/gyms">{t('seeAll')}</Link>
            </Button>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.items.map((g) => (
              <li key={g.slug}>
                <GymCard gym={g} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section id="for-gyms" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
        <div className="grid gap-8 rounded-3xl bg-card p-6 ring-1 ring-foreground/8 sm:p-10 lg:grid-cols-[1fr_1.4fr]">
          <div className="space-y-4">
            <p className="overline">{t('owners.eyebrow')}</p>
            <h2 className="text-h2 text-balance">{t('owners.title')}</h2>
            <p className="text-body text-muted-foreground">{t('owners.body')}</p>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="lg" variant="pop">
                <Link href="/register">{t('owners.cta')}</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/contact?topic=GYM_SIGNUP">{t('owners.talk')}</Link>
              </Button>
            </div>
            <p className="flex items-center gap-2 text-caption text-muted-foreground">
              <Smartphone className="size-4" /> {t('owners.phones')}
            </p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {FEATURES.map(({ key, icon: Icon }) => (
              <li key={key} className="space-y-2 rounded-2xl bg-muted/50 p-4">
                <span className="grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground">
                  <Icon className="size-5" />
                </span>
                <p className="text-title">{t(`owners.features.${key}.title`)}</p>
                <p className="text-body text-muted-foreground">{t(`owners.features.${key}.body`)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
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
