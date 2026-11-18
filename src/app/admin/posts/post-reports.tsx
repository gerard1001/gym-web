'use client';

import { Eye, EyeOff, Inbox, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useModeration, usePostReports } from '@/features/post-moderation/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDateTime } from '@/lib/format';
import type { GymPostReportInfo } from '@/shared';

import { ReasonDialog } from '../billing/admin-billing';

/** Posts visitors reported: read it, then take it down (with a reason the gym sees) or dismiss. */
export function PostReports() {
  const t = useTranslations('admin.posts');
  const [all, setAll] = useState(false);
  const { data, isPending } = usePostReports(all);
  const m = useModeration();
  const [hiding, setHiding] = useState<GymPostReportInfo | null>(null);
  const onError = (e: unknown) => toast.error(errorMessage(e));

  return (
    <div className="space-y-6">
      <PageHeader title={t('title')} description={t('subtitle')} />
      <label className="flex items-center gap-2 text-body font-semibold">
        <Switch checked={all} onCheckedChange={setAll} /> {t('showResolved')}
      </label>
      {isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : !data?.length ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Inbox />
            </EmptyMedia>
            <EmptyTitle>{t('empty')}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="space-y-3">
          {data.map((r) => (
            <li key={r.id}>
              <Card className="py-0">
                <CardContent className="space-y-3 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`/gyms/${r.gym.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold hover:underline"
                    >
                      {r.gym.name}
                    </a>
                    <span className="text-caption text-muted-foreground">{formatDateTime(r.createdAt)}</span>
                    {r.post.status === 'HIDDEN' ? <Badge variant="destructive">{t('hidden')}</Badge> : null}
                    {r.resolvedAt ? <Badge variant="neutral">{t('resolved')}</Badge> : null}
                  </div>
                  <p className="rounded-xl bg-warning-soft p-3 text-body text-warning-soft-foreground">
                    {t('reason', { reason: r.reason })}
                  </p>
                  <div className="space-y-1 rounded-xl p-3 ring-1 ring-border">
                    <p className="font-semibold">{r.post.title}</p>
                    {/* the plain-text version: what was written, without any formatting */}
                    <p className="text-body whitespace-pre-line">{r.post.text}</p>
                    {r.post.images.length ? (
                      <div className="flex gap-2 pt-1">
                        {r.post.images.map((img) => (
                          // eslint-disable-next-line @next/next/no-img-element -- API image
                          <img
                            key={img.name}
                            src={img.url}
                            alt=""
                            className="size-20 rounded-lg object-cover"
                          />
                        ))}
                      </div>
                    ) : null}
                    {r.post.hiddenReason ? (
                      <p className="text-caption text-destructive-soft-foreground">
                        {t('hiddenBecause', { reason: r.post.hiddenReason })}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {r.post.status === 'HIDDEN' ? (
                      <Button
                        size="sm"
                        variant="outline"
                        loading={m.unhide.isPending && m.unhide.variables === r.post.id}
                        onClick={() =>
                          m.unhide.mutate(r.post.id, {
                            onSuccess: () => toast.success(t('unhidden')),
                            onError,
                          })
                        }
                      >
                        <Eye data-icon="inline-start" /> {t('unhide')}
                      </Button>
                    ) : (
                      <Button size="sm" variant="destructive" onClick={() => setHiding(r)}>
                        <EyeOff data-icon="inline-start" /> {t('hide')}
                      </Button>
                    )}
                    {!r.resolvedAt ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        loading={m.dismiss.isPending && m.dismiss.variables === r.id}
                        onClick={() =>
                          m.dismiss.mutate(r.id, { onSuccess: () => toast.success(t('dismissed')), onError })
                        }
                      >
                        <X data-icon="inline-start" /> {t('dismiss')}
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
      {hiding ? (
        <ReasonDialog
          title={t('hideTitle', { gym: hiding.gym.name })}
          description={t('hideBody')}
          action={t('hide')}
          onClose={() => setHiding(null)}
          run={(reason) => m.hide.mutateAsync({ postId: hiding.post.id, reason })}
        />
      ) : null}
    </div>
  );
}
