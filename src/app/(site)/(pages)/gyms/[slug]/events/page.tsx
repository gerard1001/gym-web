import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getPublicGym, getPublicGymEvents } from '@/features/public/server';
import { accentFor } from '@/lib/brand-color';

import { EventCard } from '../event-card';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const gym = await getPublicGym(slug);
  return { title: gym ? `${gym.name}: events` : 'Gym not found' };
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto my-10 h-96 max-w-3xl rounded-2xl" />}>
      <Events {...props} />
    </Suspense>
  );
}

async function Events({ params }: Props) {
  const { slug } = await params;
  const [gym, events] = await Promise.all([getPublicGym(slug), getPublicGymEvents(slug)]);
  if (!gym || !events) notFound();
  if (gym.slug !== slug) permanentRedirect(`/gyms/${gym.slug}/events`);
  const t = await getTranslations('site.gym.event');
  return (
    <div
      className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6"
      style={{ '--gym-accent': accentFor(gym.brandColor) } as React.CSSProperties}
    >
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href={`/gyms/${slug}`}>← {t('back', { name: gym.name })}</Link>
      </Button>
      <h1 className="text-h1">{t('eventsTitle', { name: gym.name })}</h1>
      {events.length ? (
        <div className="space-y-3">
          {events.map((e) => (
            <EventCard key={e.id} event={e} slug={slug} currency={gym.currency} />
          ))}
        </div>
      ) : (
        <p className="text-body text-muted-foreground">{t('noEvents')}</p>
      )}
    </div>
  );
}
