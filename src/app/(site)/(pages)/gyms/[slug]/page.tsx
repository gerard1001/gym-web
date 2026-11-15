import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';
import { getPublicGym, getPublicPromotions } from '@/features/public/server';

import { GymPage } from './gym-page';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const gym = await getPublicGym(slug);
  if (!gym) return { title: 'Gym not found' };
  const place = [gym.district, gym.city].filter(Boolean).join(', ');
  return {
    title: gym.name,
    description:
      gym.tagline ?? `${gym.name}${place ? ` in ${place}` : ''}: plans, opening hours and how to get there.`,
    openGraph: gym.logoUrl ? { images: [gym.logoUrl] } : undefined,
    alternates: { canonical: `/gyms/${gym.slug}` },
  };
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto my-10 h-[32rem] max-w-6xl rounded-2xl" />}>
      <GymContent params={params} />
    </Suspense>
  );
}

async function GymContent({ params }: Props) {
  const { slug } = await params;
  const [gym, promotions] = await Promise.all([getPublicGym(slug), getPublicPromotions(slug)]);
  if (!gym) notFound();
  // an earlier address: send people (and search engines) to the current one
  if (gym.slug !== slug) permanentRedirect(`/gyms/${gym.slug}`);
  return <GymPage gym={gym} promotions={promotions ?? []} />;
}
