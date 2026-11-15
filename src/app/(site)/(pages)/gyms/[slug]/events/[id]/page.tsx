import { CalendarDays, MapPin, Users } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getPublicGym, getPublicGymEvent } from '@/features/public/server';
import { accentFor } from '@/lib/brand-color';
import { formatDateTime, formatTime } from '@/lib/format';

import { Places, Price } from '../../event-card';
import { EventSignup } from '../../event-signup';

type Props = { params: Promise<{ slug: string; id: string }> };
const TZ = 'Africa/Kigali';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, id } = await params;
  const [gym, event] = await Promise.all([getPublicGym(slug), getPublicGymEvent(slug, id)]);
  if (!gym || !event) return { title: 'Event not found' };
  return {
    title: `${event.title} · ${gym.name}`,
    description: event.description.slice(0, 160),
    openGraph: event.coverUrl ? { images: [event.coverUrl] } : undefined,
  };
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto my-10 h-[32rem] max-w-3xl rounded-2xl" />}>
      <EventPage {...props} />
    </Suspense>
  );
}

/** One event: what, when, where, places left, and the sign-up form. */
async function EventPage({ params }: Props) {
  const { slug, id } = await params;
  const [gym, e] = await Promise.all([getPublicGym(slug), getPublicGymEvent(slug, id)]);
  if (!gym || !e) notFound();
  if (gym.slug !== slug) permanentRedirect(`/gyms/${gym.slug}/events/${id}`);
  const t = await getTranslations('site.gym.event');
  return (
    <div
      className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6"
      style={{ '--gym-accent': accentFor(gym.brandColor) } as React.CSSProperties}
    >
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href={`/gyms/${slug}`}>← {t('back', { name: gym.name })}</Link>
      </Button>
      {e.coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- resized WebP from the API
        <img src={e.coverUrl} alt="" className="aspect-[2/1] w-full rounded-2xl object-cover" />
      ) : null}
      <header className="space-y-2">
        <h1 className="text-h1 text-balance">{e.title}</h1>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-4" /> {formatDateTime(e.startsAt, TZ)}–{formatTime(e.endsAt, TZ)}
          </span>
          {(e.location ?? e.branchName) ? (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-4" /> {e.location ?? e.branchName}
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1.5">
            <Users className="size-4" /> <Places event={e} />
          </span>
          <Price event={e} currency={gym.currency} />
        </p>
        {e.price ? <p className="text-caption text-muted-foreground">{t('payNote')}</p> : null}
      </header>
      <p className="text-body whitespace-pre-line">{e.description}</p>
      <section className="rounded-2xl bg-card p-5 ring-1 ring-foreground/8">
        {e.cancelled ? (
          <p className="text-body font-semibold text-destructive-soft-foreground">{t('cancelled')}</p>
        ) : !e.signupOpen ? (
          <p className="text-body text-muted-foreground">{t('closed')}</p>
        ) : (
          <div className="space-y-4">
            <p className="text-caption text-muted-foreground">
              {t('closes', { when: formatDateTime(e.signupDeadline, TZ) })}
            </p>
            <EventSignup slug={slug} event={e} />
          </div>
        )}
      </section>
    </div>
  );
}
