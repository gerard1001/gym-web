import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { Suspense } from 'react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getPublicGym, getPublicGymPost } from '@/features/public/server';
import { accentFor } from '@/lib/brand-color';

import { PostArticle } from '../../gym-extras';

type Props = { params: Promise<{ slug: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, id } = await params;
  const [gym, post] = await Promise.all([getPublicGym(slug), getPublicGymPost(slug, id)]);
  if (!gym || !post) return { title: 'Post not found' };
  return {
    title: `${post.title} · ${gym.name}`,
    description: post.excerpt.slice(0, 160),
    openGraph: (post.cover ?? post.images[0]) ? { images: [(post.cover ?? post.images[0])!.url] } : undefined,
  };
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto my-10 h-96 max-w-3xl rounded-2xl" />}>
      <Post {...props} />
    </Suspense>
  );
}

/** One post on its own (the link people share). */
async function Post({ params }: Props) {
  const { slug, id } = await params;
  const [gym, post] = await Promise.all([getPublicGym(slug), getPublicGymPost(slug, id)]);
  if (!gym || !post) notFound();
  if (gym.slug !== slug) permanentRedirect(`/gyms/${gym.slug}/posts/${id}`);
  return (
    <div
      className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6"
      style={{ '--gym-accent': accentFor(gym.brandColor) } as React.CSSProperties}
    >
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href={`/gyms/${slug}`}>← {gym.name}</Link>
      </Button>
      <PostArticle post={post} slug={slug} />
    </div>
  );
}
