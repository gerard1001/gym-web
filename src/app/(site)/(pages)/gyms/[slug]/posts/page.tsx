import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getPublicGym, getPublicGymPosts } from '@/features/public/server';
import { accentFor } from '@/lib/brand-color';

import { PostTeaser } from '../gym-extras';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const gym = await getPublicGym(slug);
  return { title: gym ? `${gym.name}: news` : 'Gym not found' };
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto my-10 h-96 max-w-3xl rounded-2xl" />}>
      <Posts {...props} />
    </Suspense>
  );
}

/** All of a gym's public posts, 10 a page. */
async function Posts({ params, searchParams }: Props) {
  const { slug } = await params;
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const [gym, posts] = await Promise.all([getPublicGym(slug), getPublicGymPosts(slug, page)]);
  if (!gym || !posts) notFound();
  if (gym.slug !== slug) permanentRedirect(`/gyms/${gym.slug}/posts`);
  const t = await getTranslations('site.gym');
  const pages = Math.max(1, Math.ceil(posts.total / posts.pageSize));
  return (
    <div
      className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6"
      style={{ '--gym-accent': accentFor(gym.brandColor) } as React.CSSProperties}
    >
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href={`/gyms/${slug}`}>← {gym.name}</Link>
      </Button>
      <h1 className="text-h1">{t('newsTitle', { name: gym.name })}</h1>
      {posts.items.length ? (
        <div className="space-y-3">
          {posts.items.map((p) => (
            <PostTeaser key={p.id} post={p} slug={slug} />
          ))}
        </div>
      ) : (
        <p className="text-body text-muted-foreground">{t('noPosts')}</p>
      )}
      {pages > 1 ? (
        <div className="flex items-center justify-between">
          {page > 1 ? (
            <Button asChild variant="outline" size="sm">
              <Link href={`/gyms/${slug}/posts?page=${page - 1}`}>{t('newer')}</Link>
            </Button>
          ) : (
            <span />
          )}
          <span className="text-caption text-muted-foreground">{t('page', { page, pages })}</span>
          {page < pages ? (
            <Button asChild variant="outline" size="sm">
              <Link href={`/gyms/${slug}/posts?page=${page + 1}`}>{t('older')}</Link>
            </Button>
          ) : (
            <span />
          )}
        </div>
      ) : null}
    </div>
  );
}
