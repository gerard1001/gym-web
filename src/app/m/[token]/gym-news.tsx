'use client';

import { Lock, Pin } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { usePortalPosts } from '@/features/portal/queries';
import { formatDate } from '@/lib/format';

/** The gym's posts on the member page, members-only ones included. Plain text, never HTML. */
export function GymNews({ token }: { token: string }) {
  const t = useTranslations('portal.news');
  const { data: posts } = usePortalPosts(token);
  if (!posts?.length) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {posts.map((p) => (
            <li key={p.id} className="space-y-1.5 py-3">
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                {p.pinned ? (
                  <Pin className="size-3.5 text-[var(--gym-accent)]" aria-label={t('pinned')} />
                ) : null}
                {p.title}
                {p.visibility === 'MEMBERS' ? (
                  <Badge variant="secondary">
                    <Lock data-icon="inline-start" /> {t('membersOnly')}
                  </Badge>
                ) : null}
              </p>
              {p.publishAt ? (
                <p className="text-caption text-muted-foreground">{formatDate(p.publishAt)}</p>
              ) : null}
              <p className="text-body whitespace-pre-line">{p.body}</p>
              {p.images.length ? (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {p.images.map((img) => (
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
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
