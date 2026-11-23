'use client';

import { CalendarDays, Check, Clock, LoaderCircle, MapPin, Tag } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { cn } from '@/lib/utils';

const STEPS = ['plan', 'pay', 'walkIn', 'renew'] as const;
type Step = (typeof STEPS)[number];
const DESK_ICONS = { plan: Tag, pay: Clock, walkIn: Check, renew: CalendarDays } as const;

/** A media query as a store, so server and first client render agree (false until hydrated). */
function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/**
 * How joining works. Large screens: four steps on the left drive a phone on the right (what the
 * member sees) and a small card beside it (what the front desk sees), playing on their own every
 * 5 s until the visitor picks one. Phones: no device frame and no auto-play (nothing moves while
 * reading); the steps are cards in a row the visitor swipes, each with the top of its screen.
 */
export function HowJoining() {
  const t = useTranslations('site.landing.how');
  const [step, setStep] = useState(0);
  const wide = useMedia('(min-width: 1024px)');
  const reduce = useMedia('(prefers-reduced-motion: reduce)');
  const [picked, setPicked] = useState(false);
  const auto = wide && !reduce && !picked;

  useEffect(() => {
    if (!auto) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setStep((s) => (s + 1) % STEPS.length);
    }, 5000);
    return () => window.clearInterval(id);
  }, [auto]);

  const key = STEPS[step]!;

  return (
    <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
      <div>
        <p className="text-sm font-semibold text-link">{t('eyebrow')}</p>
        <h2 className="mt-3 font-heading text-h1 font-extrabold sm:text-display">{t('title')}</h2>
        <p className="mt-4 max-w-lg text-body text-muted-foreground sm:text-lg">{t('body')}</p>
        <ol className="mt-7 hidden gap-1.5 lg:grid">
          {STEPS.map((s, i) => {
            const on = i === step;
            return (
              <li
                key={s}
                className={cn(
                  'relative overflow-hidden rounded-2xl border border-transparent transition-[background-color,border-color,box-shadow] hover:border-border hover:bg-card/70',
                  on && 'border-border bg-card shadow-sm hover:bg-card lg:shadow-md',
                )}
              >
                <button
                  type="button"
                  aria-expanded={on}
                  onClick={() => {
                    setStep(i);
                    setPicked(true);
                  }}
                  className="flex w-full gap-3.5 px-3.5 py-3.5 text-left sm:gap-4 sm:px-4 sm:pt-4 sm:pb-5"
                >
                  <span
                    className={cn(
                      'grid size-8 shrink-0 place-items-center rounded-lg border bg-card text-sm font-semibold text-muted-foreground transition-colors',
                      on && 'border-foreground bg-foreground text-background',
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-title text-muted-foreground', on && 'text-foreground')}>
                      {t(`steps.${s}.title`)}
                    </span>
                    {on ? (
                      <span className="mt-1 block text-body text-muted-foreground">
                        {t(`steps.${s}.body`)}
                      </span>
                    ) : null}
                  </span>
                </button>
                {on && auto ? (
                  <span aria-hidden className="absolute inset-x-4 bottom-0 h-0.5 overflow-hidden bg-muted">
                    <span
                      key={step}
                      className="block h-full bg-primary motion-safe:animate-[fill_5s_linear_both]"
                    />
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
        {/* phones: the four steps side by side, swiped one at a time, each with a glimpse of its screen */}
        <StepRail />
        <p className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground lg:pl-4">
          <span>{t('worksWith')}</span>
          <b className="font-semibold text-foreground/80">{t('momo')}</b>
          <b className="font-semibold text-foreground/80">{t('airtel')}</b>
          <b className="font-semibold text-foreground/80">{t('cash')}</b>
        </p>
      </div>

      <div className="relative hidden py-7 lg:flex">
        <div aria-hidden className="absolute inset-y-0 right-0 left-10 rounded-3xl dots" />
        <Phone step={key} />
        <div
          aria-live="polite"
          className="absolute top-1/2 right-0 w-52 -translate-y-1/2 rounded-2xl border bg-card p-3.5 shadow-lg before:absolute before:top-1/2 before:-left-7 before:w-7 before:border-t-[1.5px] before:border-dashed before:border-border"
        >
          <p className="text-[0.6875rem] font-semibold tracking-wider text-muted-foreground uppercase">
            {t('desk')}
          </p>
          <DeskLine step={key} className="mt-2" />
        </div>
      </div>
    </div>
  );
}

/** Phones: one card per step in a swipeable row (snaps), with dots that follow and jump. */
function StepRail() {
  const t = useTranslations('site.landing.how');
  const rail = useRef<HTMLOListElement>(null);
  const [at, setAt] = useState(0);
  const cardWidth = () => {
    const first = rail.current?.firstElementChild as HTMLElement | null;
    return first ? first.offsetWidth + 12 : 1;
  };
  return (
    <div className="mt-6 lg:hidden">
      <ol
        ref={rail}
        aria-label={t('title')}
        onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / cardWidth()))}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto scroll-smooth px-4 pb-1 after:w-1 after:shrink-0 after:content-[''] motion-reduce:scroll-auto"
      >
        {STEPS.map((s, i) => (
          <li
            key={s}
            aria-label={t('stepOf', { n: i + 1, total: STEPS.length })}
            className="flex w-[84%] max-w-80 shrink-0 snap-center flex-col rounded-2xl border bg-card p-4"
          >
            <p className="flex items-center gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-foreground text-xs font-semibold text-background">
                {i + 1}
              </span>
              <b className="text-title">{t(`steps.${s}.title`)}</b>
            </p>
            <p className="mt-2 text-body text-muted-foreground">{t(`steps.${s}.body`)}</p>
            <div className="mt-auto pt-3">
              <div aria-hidden className="relative h-44 overflow-hidden rounded-xl border bg-background">
                <ScreenContent step={s} className="p-3 motion-safe:animate-none" />
                <span className="absolute inset-x-0 bottom-0 h-10 bg-linear-to-t from-background to-transparent" />
              </div>
            </div>
            <DeskLine step={s} className="mt-3" />
          </li>
        ))}
      </ol>
      <div className="mt-3 flex justify-center gap-1.5">
        {STEPS.map((s, i) => (
          <button
            key={s}
            type="button"
            aria-label={t('goToStep', { n: i + 1 })}
            aria-current={at === i ? 'step' : undefined}
            onClick={() => rail.current?.scrollTo({ left: i * cardWidth() })}
            className="grid size-6 place-items-center"
          >
            <span
              className={cn(
                'h-1.5 rounded-full bg-border transition-all',
                at === i ? 'w-5 bg-foreground' : 'w-1.5',
              )}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

/** What the front desk sees at this step: an icon, a line and a detail. */
function DeskLine({ step, className }: { step: Step; className?: string }) {
  const t = useTranslations('site.landing.how');
  const Icon = DESK_ICONS[step];
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-link">
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="min-w-0 text-caption">
        <b className="block text-foreground">
          <span className="text-muted-foreground lg:hidden">{t('deskShort')} </span>
          {t(`steps.${step}.deskTitle`)}
        </b>
        <span className="text-muted-foreground">{t(`steps.${step}.deskLine`)}</span>
      </span>
    </span>
  );
}

/** A phone with the member's screen for the current step (illustration, not interactive). */
function Phone({ step }: { step: Step }) {
  const t = useTranslations('site.landing.how.phone');
  return (
    <div
      role="img"
      aria-label={t('label')}
      className="relative h-[37rem] w-[18.25rem] shrink-0 rounded-[2.9rem] bg-foreground p-2.5 shadow-[0_44px_80px_-36px_rgb(0_0_0/0.55)] dark:bg-neutral-800"
    >
      <span
        aria-hidden
        className="absolute top-5 left-1/2 z-10 h-6 w-[5.4rem] -translate-x-1/2 rounded-full bg-foreground dark:bg-neutral-800"
      />
      <div className="flex size-full flex-col overflow-hidden rounded-[2.25rem] bg-background">
        <ScreenContent step={step} className="flex-1 px-4 pt-12 pb-4" />
      </div>
    </div>
  );
}

/** The member's screen for a step (illustration, not interactive): in the phone, or a card on phones. */
function ScreenContent({ step, className }: { step: Step; className?: string }) {
  const t = useTranslations('site.landing.how.phone');
  return (
    <div key={step} className={cn('flex flex-col gap-3 motion-safe:animate-rise', className)}>
      {step === 'plan' ? (
        <>
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-foreground text-xs font-extrabold text-background">
              KF
            </span>
            <span>
              <b className="block text-sm">{t('gym')}</b>
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="size-3" /> {t('gymMeta')}
              </span>
            </span>
          </div>
          <p className="mt-1 text-[0.6875rem] font-semibold tracking-wider text-muted-foreground uppercase">
            {t('choose')}
          </p>
          <Option label={t('dayPass')} price="3,000" />
          <Option label={t('monthly')} price="25,000" note={t('mostChosen')} on />
          <Option label={t('threeMonths')} price="65,000" sub={t('perMonth')} />
          <span className="text-[0.6875rem] text-muted-foreground">{t('pricesBy')}</span>
          <span className="mt-auto grid h-11 place-items-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground">
            {t('continue')}
          </span>
        </>
      ) : step === 'pay' ? (
        <>
          <b className="text-base">{t('payTitle')}</b>
          <p className="text-[0.6875rem] font-semibold tracking-wider text-muted-foreground uppercase">
            {t('payWith')}
          </p>
          <Option label={t('momo')} on />
          <Option label={t('airtel')} />
          <div className="flex justify-between rounded-xl border bg-card px-3 py-2.5 text-sm">
            <span className="text-xs text-muted-foreground">{t('phone')}</span>
            <b className="tabular-nums">078 ••• 412</b>
          </div>
          <div className="mt-2 rounded-2xl border bg-card p-4 text-center">
            <LoaderCircle className="mx-auto size-7 text-link motion-safe:animate-spin" aria-hidden />
            <b className="mt-2 block text-sm">{t('approve')}</b>
            <span className="mt-1 block text-xs text-muted-foreground">{t('approveHint')}</span>
          </div>
        </>
      ) : step === 'walkIn' ? (
        <>
          <span className="flex items-center gap-2 rounded-xl bg-success-soft px-3 py-2.5 text-xs font-semibold text-success-soft-foreground">
            <Check className="size-4" /> {t('checkedIn')}
          </span>
          <div className="rounded-2xl bg-foreground p-4 text-background">
            <div className="flex justify-between text-sm">
              <b>{t('gym')}</b>
              <span className="text-xs opacity-70">{t('monthly')}</span>
            </div>
            <div className="mx-auto my-3.5 grid size-36 place-items-center rounded-xl bg-white">
              <QrMark />
            </div>
            <div className="flex justify-between text-xs tabular-nums opacity-70">
              <span>{t('validUntil')}</span>
              <span>{t('daysLeft')}</span>
            </div>
            <span className="mt-2 block h-1 rounded-full bg-white/15">
              <span className="block h-full w-[94%] rounded-full bg-success" />
            </span>
          </div>
          <span className="text-center text-xs text-muted-foreground">{t('showCode')}</span>
        </>
      ) : (
        <>
          <div className="flex gap-2.5 rounded-2xl border bg-card p-3 shadow-md">
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-foreground text-background">
              <MapPin className="size-3.5" />
            </span>
            <span className="text-xs leading-relaxed">
              <b>GymPin</b> <span className="text-muted-foreground">· {t('now')}</span>
              <span className="block text-foreground/80">{t('reminder')}</span>
            </span>
          </div>
          <div className="rounded-2xl border bg-card p-4">
            <span className="text-xs text-muted-foreground">{t('planLine')}</span>
            <span className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-warning-soft-foreground">
              <Clock className="size-3.5" /> {t('endsIn')}
            </span>
            <div className="mt-3 grid grid-cols-2 gap-2 tabular-nums">
              <span className="rounded-lg bg-muted/60 p-2.5">
                <b className="block text-lg">14</b>
                <span className="text-[0.6875rem] text-muted-foreground">{t('visits')}</span>
              </span>
              <span className="rounded-lg bg-muted/60 p-2.5">
                <b className="block text-lg">5</b>
                <span className="text-[0.6875rem] text-muted-foreground">{t('classes')}</span>
              </span>
            </div>
          </div>
          <span className="mt-auto grid h-11 place-items-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground">
            {t('renew')}
          </span>
          <span className="text-center text-xs text-muted-foreground">{t('changePlan')}</span>
        </>
      )}
    </div>
  );
}

function Option({
  label,
  price,
  note,
  sub,
  on,
}: {
  label: string;
  price?: string;
  note?: string;
  sub?: string;
  on?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex items-center gap-2.5 rounded-xl border bg-card px-3 py-2.5',
        on && 'border-primary ring-3 ring-primary/10',
      )}
    >
      <span
        className={cn(
          'size-4 shrink-0 rounded-full border-[1.5px] border-neutral-300',
          on && 'border-[5px] border-primary',
        )}
      />
      <span className="min-w-0 flex-1">
        <b className="block text-sm">{label}</b>
        {note ? <span className="text-[0.6875rem] font-semibold text-link">{note}</span> : null}
        {sub ? <span className="text-[0.6875rem] text-muted-foreground">{sub}</span> : null}
      </span>
      {price ? <b className="text-sm tabular-nums">{price}</b> : null}
    </div>
  );
}

/** A decorative check-in code (not a real one). */
function QrMark() {
  return (
    <svg viewBox="0 0 21 21" className="size-32 text-neutral-950" aria-hidden>
      <path fill="currentColor" d="M0 0h7v7H0zM14 0h7v7h-7zM0 14h7v7H0z" />
      <path fill="white" d="M1 1h5v5H1zM15 1h5v5h-5zM1 15h5v5H1z" />
      <path
        fill="currentColor"
        d="M2 2h3v3H2zM16 2h3v3h-3zM2 16h3v3H2zM8 0h1v2H8zM10 1h2v1h-2zM8 3h3v1H8zM12 3h1v3h-1zM9 5h2v2H9zM8 8h2v1H8zM11 8h3v1h-3zM0 8h2v1H0zM3 8h2v2H3zM15 8h2v1h-2zM18 8h3v2h-3zM1 10h1v2H1zM6 9h1v3H6zM8 10h1v2H8zM10 10h2v2h-2zM13 10h1v1h-1zM16 10h1v3h-1zM19 11h1v2h-1zM3 12h2v1H3zM12 12h3v1h-3zM8 13h2v2H8zM11 14h2v1h-2zM14 14h2v2h-2zM18 14h3v1h-3zM9 16h1v2H9zM12 16h1v1h-1zM17 16h1v2h-1zM19 16h2v2h-2zM8 19h2v2H8zM11 18h3v1h-3zM15 18h1v3h-1zM12 20h2v1h-2zM18 19h1v2h-1z"
      />
    </svg>
  );
}
