import { Lock, MapPin, Users } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { formatMoney, formatTime } from '@/lib/format';
import type { PublicGymEvent } from '@/shared';

const TZ = 'Africa/Kigali';

function DateBadge({ iso }: { iso: string }) {
  const d = new Date(iso);
  return (
    <span className="grid w-14 shrink-0 place-items-center rounded-xl bg-primary py-1.5 text-primary-foreground">
      <span className="text-h3 leading-none tabular-nums">
        {new Intl.DateTimeFormat('en-GB', { day: 'numeric', timeZone: TZ }).format(d)}
      </span>
      <span className="text-[0.6875rem] font-bold uppercase">
        {new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: TZ }).format(d)}
      </span>
    </span>
  );
}

/** Places left / full / open to all, as a short line. */
export function Places({ event: e }: { event: PublicGymEvent }) {
  const t = useTranslations('site.gym.event');
  return (
    <span className={e.full ? 'font-semibold text-warning-soft-foreground' : undefined}>
      {e.full ? t('full') : e.spotsLeft === null ? t('noLimit') : t('placesLeft', { count: e.spotsLeft })}
    </span>
  );
}

export function Price({ event: e, currency }: { event: PublicGymEvent; currency: string }) {
  const t = useTranslations('site.gym.event');
  return (
    <span
      className={
        e.price
          ? 'rounded-full bg-muted px-2.5 py-1 text-caption font-bold tabular-nums'
          : 'rounded-full bg-success-soft px-2.5 py-1 text-caption font-bold text-success-soft-foreground'
      }
    >
      {e.price ? formatMoney(e.price, currency) : t('free')}
    </span>
  );
}

/** An event as a card linking to its page (where people sign up). */
export function EventCard({
  event: e,
  slug,
  currency,
}: {
  event: PublicGymEvent;
  slug: string;
  currency: string;
}) {
  const t = useTranslations('site.gym.event');
  return (
    <Link
      href={`/gyms/${slug}/events/${e.id}`}
      className="flex items-start gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/8 transition hover:ring-[var(--gym-accent)]"
    >
      <DateBadge iso={e.startsAt} />
      <span className="min-w-0 flex-1 space-y-1">
        <span className="flex flex-wrap items-center gap-2 font-semibold">
          {e.title}
          {e.visibility === 'MEMBERS' ? (
            <span className="inline-flex items-center gap-1 text-caption text-muted-foreground">
              <Lock className="size-3" /> {t('membersOnly')}
            </span>
          ) : null}
        </span>
        <span className="flex flex-wrap gap-x-3 text-caption text-muted-foreground">
          <span className="tabular-nums">
            {formatTime(e.startsAt, TZ)}–{formatTime(e.endsAt, TZ)}
          </span>
          {(e.location ?? e.branchName) ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3" /> {e.location ?? e.branchName}
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1">
            <Users className="size-3" /> <Places event={e} />
          </span>
        </span>
      </span>
      <Price event={e} currency={currency} />
    </Link>
  );
}
