import { ArrowRight, Check, ChevronRight, Clock, House, Mail, MessageCircle, Plus, X } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import { Button } from '@/components/ui/button';
import { getFeaturedGyms, getPublicCities, getPublicStats } from '@/features/public/server';

import { LocationButton } from '../_components/location-button';
import { DotField } from './_components/dot-field';
import { HeroSearch } from './_components/hero-search';
import { HowJoining } from './_components/how-joining';
import { ClassesSoon, PricesNearby, RightNow } from './_components/live-sections';
import { NearbyExplorer } from './_components/nearby-explorer';

const POPULAR = ['Strength', 'Yoga', 'Boxing', 'Swimming'] as const;
const FAQ = ['location', 'account', 'pay', 'realPrices', 'owner'] as const;

/**
 * The public home, location-first: search, then the gyms around the visitor on a map (or the
 * directory without a location), what's on right now, classes starting soon, prices, how joining
 * works, the pitch to owners, questions and support. Calm: one accent, no decoration but a dot
 * field that answers the pointer.
 */
export default async function HomePage() {
  const t = await getTranslations('site.landing');
  const [stats, cities, featured] = await Promise.all([
    getPublicStats(),
    getPublicCities(),
    getFeaturedGyms(),
  ]);
  const initial = featured?.items ?? [];

  return (
    <>
      <DotField className="pb-8 sm:pb-10">
        <section className="mx-auto max-w-6xl px-4 pt-8 text-center sm:px-6 sm:pt-20">
          {/* phones: where lists are sorted from (the header has no room for it) */}
          <LocationButton className="mx-auto md:hidden" />
          <Link
            href="/#how"
            className="inline-flex items-center gap-2.5 rounded-full border bg-card py-1 pr-3.5 pl-1.5 text-sm text-muted-foreground hover:text-foreground max-md:hidden"
          >
            <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-link">
              {t('hero.new')}
            </span>
            {t('hero.newText')}
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
          <h1 className="mx-auto mt-6 max-w-3xl font-heading text-hero sm:mt-7">
            {t('hero.title1')}
            <br />
            {t('hero.title2')}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-body text-muted-foreground sm:mt-5 sm:text-lg">
            {t('hero.body')}
          </p>
          <HeroSearch />
          <div className="-mx-4 mt-4 flex [scrollbar-width:none] items-center gap-2 overflow-x-auto [mask-image:linear-gradient(90deg,#000_85%,transparent)] px-4 text-sm text-muted-foreground sm:mx-0 sm:flex-wrap sm:justify-center sm:[mask-image:none] sm:px-0">
            <span className="mr-1 shrink-0">{t('hero.popular')}</span>
            {POPULAR.map((q) => (
              <Link
                key={q}
                href={`/gyms?q=${encodeURIComponent(q)}` as Route}
                className="inline-flex h-8 shrink-0 items-center rounded-full border bg-card px-3 text-caption font-medium text-foreground/80 hover:border-foreground/40 hover:text-foreground"
              >
                {t(`hero.chips.${q.toLowerCase() as Lowercase<(typeof POPULAR)[number]>}`)}
              </Link>
            ))}
          </div>
        </section>

        <section
          aria-label={t('nearby.mapLabel')}
          className="mx-auto mt-10 max-w-[88rem] px-3 sm:mt-14 sm:px-6 lg:px-8"
        >
          <NearbyExplorer initial={initial} cities={cities ?? []} />
        </section>
      </DotField>

      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <RightNow stats={stats} />
      </section>

      <section className="mx-auto mt-16 max-w-6xl px-4 sm:mt-28 sm:px-6">
        <SectionHead eyebrow={t('classes.eyebrow')} title={t('classes.title')} />
        <div className="mt-8">
          <ClassesSoon />
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-6xl px-4 sm:mt-28 sm:px-6">
        <SectionHead eyebrow={t('prices.eyebrow')} title={t('prices.title')} />
        <div className="mt-8">
          <PricesNearby initial={initial} />
        </div>
      </section>

      <section id="how" className="mx-auto mt-16 max-w-6xl scroll-mt-20 px-4 sm:mt-32 sm:px-6">
        <HowJoining />
      </section>

      <Owners />

      <section className="mx-auto max-w-3xl px-4 pt-16 sm:px-6 sm:pt-24">
        <div className="text-center">
          <p className="text-sm font-semibold text-link">{t('faq.eyebrow')}</p>
          <h2 className="mt-3 font-heading text-h1 font-extrabold sm:text-display">{t('faq.title')}</h2>
        </div>
        <div className="mt-8 border-t">
          {FAQ.map((k, i) => (
            <details key={k} open={i === 0} className="group border-b">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-title hover:text-link [&::-webkit-details-marker]:hidden">
                {t(`faq.items.${k}.q`)}
                <Plus className="size-5 shrink-0 transition-transform group-open:rotate-45" aria-hidden />
              </summary>
              <p className="pb-5 text-body text-muted-foreground">
                {t(`faq.items.${k}.a`)}{' '}
                {k === 'owner' ? (
                  <Link href="/register" className="font-semibold text-link hover:underline">
                    {t('faq.ownerLink')}
                  </Link>
                ) : null}
              </p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:gap-14">
        <div>
          <p className="text-sm font-semibold text-link">{t('support.eyebrow')}</p>
          <h2 className="mt-3 font-heading text-h1 font-extrabold sm:text-display">{t('support.title')}</h2>
          <p className="mt-4 text-body text-muted-foreground sm:text-lg">{t('support.body')}</p>
        </div>
        <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <SupportRow
            href="/contact"
            icon={MessageCircle}
            title={t('support.message')}
            hint={t('support.messageHint')}
          />
          <SupportRow href="/contact" icon={Mail} title={t('support.email')} hint={t('support.emailHint')} />
          <SupportRow
            href="/register"
            icon={House}
            title={t('support.owner')}
            hint={t('support.ownerHint')}
          />
        </div>
      </section>
    </>
  );
}

function SectionHead({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="max-w-2xl">
      <p className="flex items-center gap-2 text-sm font-semibold text-link">{eyebrow}</p>
      <h2 className="mt-3 font-heading text-h1 font-extrabold sm:text-display">{title}</h2>
    </div>
  );
}

function SupportRow({
  href,
  icon: Icon,
  title,
  hint,
}: {
  href: Route;
  icon: typeof Mail;
  title: string;
  hint: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-4 border-b px-5 py-4 last:border-b-0 hover:bg-muted/40"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <b className="block">{title}</b>
        <span className="text-caption text-muted-foreground">{hint}</span>
      </span>
      <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
    </Link>
  );
}

/** The one dark band: for gym owners, with a glimpse of the members screen they'd get. */
async function Owners() {
  const t = await getTranslations('site.landing.owners');
  const rows = [
    { name: 'Aline Uwase', plan: t('demo.monthly'), status: 'active' },
    { name: 'Eric Mugisha', plan: t('demo.threeMonths'), status: 'expiring' },
    { name: 'Diane Ingabire', plan: t('demo.dayPass'), status: 'checkedIn' },
    { name: 'Patrick Habimana', plan: t('demo.monthly'), status: 'expired' },
  ] as const;
  return (
    <section id="for-gyms" className="mt-20 scroll-mt-16 bg-neutral-950 text-white sm:mt-28">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 py-14 sm:px-6 sm:py-24 lg:grid-cols-2">
        <div>
          <p className="text-sm font-semibold text-brand-300">{t('eyebrow')}</p>
          <h2 className="mt-3 font-heading text-h1 font-extrabold text-white sm:text-display">
            {t('title')}
          </h2>
          <p className="mt-4 text-body text-white/70 sm:text-lg">{t('body')}</p>
          <ul className="mt-7 grid grid-cols-1 gap-3 text-white/85 sm:grid-cols-2">
            {(['map', 'payments', 'checkin', 'branches'] as const).map((k) => (
              <li key={k} className="flex gap-2.5">
                <Check className="mt-0.5 size-4 shrink-0 text-brand-300" aria-hidden /> {t(`points.${k}`)}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-2.5">
            <Button asChild size="lg" className="bg-white text-neutral-950 hover:bg-white/90">
              <Link href="/register">{t('cta')}</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
            >
              <Link href="/sign-in">{t('signIn')}</Link>
            </Button>
          </div>
        </div>
        <div
          aria-hidden
          className="overflow-hidden rounded-2xl bg-card text-foreground shadow-[0_30px_60px_-20px_rgb(0_0_0/0.5)] max-sm:hidden"
        >
          <div className="flex items-center justify-between border-b px-5 py-3.5">
            <b>{t('demo.members')}</b>
            <span className="text-caption text-muted-foreground tabular-nums">{t('demo.summary')}</span>
          </div>
          <div className="grid grid-cols-[1.3fr_0.9fr_1.4fr] text-sm">
            {[t('demo.name'), t('demo.plan'), t('demo.status')].map((h) => (
              <span key={h} className="bg-muted/50 px-5 py-2.5 text-xs font-semibold text-muted-foreground">
                {h}
              </span>
            ))}
            {rows.map((r) => (
              <Fragmentish key={r.name}>
                <span className="border-t px-5 py-3">{r.name}</span>
                <span className="border-t px-5 py-3">{r.plan}</span>
                <span
                  className={
                    r.status === 'expired'
                      ? 'flex items-center gap-1.5 border-t px-5 py-3 whitespace-nowrap text-destructive-soft-foreground'
                      : r.status === 'expiring'
                        ? 'flex items-center gap-1.5 border-t px-5 py-3 whitespace-nowrap text-warning-soft-foreground'
                        : 'flex items-center gap-1.5 border-t px-5 py-3 whitespace-nowrap text-success-soft-foreground'
                  }
                >
                  {r.status === 'expired' ? (
                    <X className="size-3.5" />
                  ) : r.status === 'expiring' ? (
                    <Clock className="size-3.5" />
                  ) : (
                    <Check className="size-3.5" />
                  )}
                  {t(`demo.statuses.${r.status}`)}
                </span>
              </Fragmentish>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Grid cells for one row (keeps the three cells together without a wrapper element). */
function Fragmentish({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
