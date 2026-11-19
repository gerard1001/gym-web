'use client';

import { Lock, Pin } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { ResponsiveDialog } from '@/components/responsive-dialog';
import { RichText } from '@/components/rich-text/rich-text';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { usePortalPost, usePortalPosts } from '@/features/portal/queries';
import { formatDate } from '@/lib/format';

/** The gym's posts on the member page (members-only ones included): cards that open the post. */
export function GymNews({ token }: { token: string }) {
  const t = useTranslations('portal.news');
  const { data: posts } = usePortalPosts(token);
  const [open, setOpen] = useState<string | null>(null);
  if (!posts?.length) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="-mx-2 space-y-1">
          {posts.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setOpen(p.id)}
                className="flex w-full gap-3 rounded-xl p-2 text-left transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <span className="min-w-0 flex-1 space-y-1">
                  <span className="flex flex-wrap items-center gap-2 font-semibold">
                    {p.pinned ? (
                      <Pin className="size-3.5 text-[var(--gym-accent)]" aria-label={t('pinned')} />
                    ) : null}
                    <span className="line-clamp-2">{p.title}</span>
                    {p.visibility === 'MEMBERS' ? (
                      <Badge variant="secondary">
                        <Lock data-icon="inline-start" /> {t('membersOnly')}
                      </Badge>
                    ) : null}
                  </span>
                  {p.publishAt ? (
                    <span className="block text-caption text-muted-foreground">
                      {formatDate(p.publishAt)}
                    </span>
                  ) : null}
                  <span className="line-clamp-2 block text-caption text-muted-foreground">{p.excerpt}</span>
                </span>
                {p.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element -- signed, resized WebP
                  <img
                    src={p.cover.url}
                    alt=""
                    loading="lazy"
                    className="aspect-[4/3] w-24 shrink-0 self-center rounded-lg object-cover"
                  />
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      </CardContent>
      {open ? (
        <PostDialog
          token={token}
          id={open}
          title={posts.find((p) => p.id === open)?.title ?? ''}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </Card>
  );
}

function PostDialog({
  token,
  id,
  title,
  onClose,
}: {
  token: string;
  id: string;
  title: string;
  onClose: () => void;
}) {
  const { data: post } = usePortalPost(token, id);
  return (
    <ResponsiveDialog
      open
      wide
      onOpenChange={(o) => !o && onClose()}
      title={title}
      description={post?.publishAt ? formatDate(post.publishAt) : undefined}
    >
      <div className="-mx-1 space-y-4 px-1 pb-1 md:max-h-[70dvh] md:overflow-y-auto">
        {!post ? (
          <Skeleton className="h-64 rounded-xl" />
        ) : (
          <>
            {post.cover ? (
              // eslint-disable-next-line @next/next/no-img-element -- signed, resized WebP
              <img src={post.cover.url} alt="" className="aspect-[16/9] w-full rounded-xl object-cover" />
            ) : null}
            <RichText html={post.content} />
            {post.images.length ? (
              <div className="grid grid-cols-2 gap-2">
                {post.images.map((img) => (
                  // eslint-disable-next-line @next/next/no-img-element -- signed, resized WebP
                  <img
                    key={img.name}
                    src={img.url}
                    alt=""
                    loading="lazy"
                    className="aspect-[4/3] w-full rounded-xl object-cover"
                  />
                ))}
              </div>
            ) : null}
          </>
        )}
      </div>
    </ResponsiveDialog>
  );
}
