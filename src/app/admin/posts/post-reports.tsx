'use client';

import { ChevronDown, ExternalLink, Eye, EyeOff, Inbox, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/page-header';
import { RichText } from '@/components/rich-text/rich-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useModeration, usePostReports } from '@/features/post-moderation/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { GymPostReportInfo } from '@/shared';

import { ReasonDialog } from '../_components/reason-dialog';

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
                    <span className="text-caption text-muted-foreground">
                      {t('reportedOn', { date: formatDateTime(r.createdAt) })}
                    </span>
                    {r.post.status === 'HIDDEN' ? <Badge variant="destructive">{t('hidden')}</Badge> : null}
                    {r.resolvedAt ? <Badge variant="neutral">{t('resolved')}</Badge> : null}
                  </div>
                  <p className="rounded-xl bg-warning-soft p-3 text-body text-warning-soft-foreground">
                    {t('reason', { reason: r.reason })}
                  </p>
                  <ReportedPost report={r} />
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

/** The post as people saw it: cover, title, the formatted text (folded when long) and photos. */
function ReportedPost({ report: r }: { report: GymPostReportInfo }) {
  const t = useTranslations('admin.posts');
  const [open, setOpen] = useState(false);
  const p = r.post;
  const long = p.text.length > 400 || p.content.includes('<img') || p.content.includes('<iframe');
  return (
    <div className="space-y-3 rounded-xl p-3 ring-1 ring-border">
      <div className="flex gap-3">
        {p.cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- API image
          <img src={p.cover.url} alt="" className="aspect-[4/3] w-24 shrink-0 rounded-lg object-cover" />
        ) : null}
        <div className="min-w-0 flex-1 space-y-1">
          <p className="font-semibold">{p.title}</p>
          {p.visibility === 'PUBLIC' && p.status === 'PUBLISHED' ? (
            <a
              href={`/gyms/${r.gym.slug}/posts/${p.id}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-caption font-semibold text-link"
            >
              {t('openPost')} <ExternalLink className="size-3.5" />
            </a>
          ) : null}
        </div>
      </div>
      <div className={cn('relative', long && !open && 'max-h-48 overflow-hidden')}>
        <RichText html={p.content} />
        {long && !open ? (
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-card to-transparent" />
        ) : null}
      </div>
      {long && !open ? (
        <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
          <ChevronDown data-icon="inline-start" /> {t('showText')}
        </Button>
      ) : null}
      {p.images.length ? (
        <div className="flex flex-wrap gap-2">
          {p.images.map((img) => (
            // eslint-disable-next-line @next/next/no-img-element -- API image
            <img key={img.name} src={img.url} alt="" className="size-20 rounded-lg object-cover" />
          ))}
        </div>
      ) : null}
      {p.hiddenReason ? (
        <p className="text-caption text-destructive-soft-foreground">
          {t('hiddenBecause', { reason: p.hiddenReason })}
        </p>
      ) : null}
    </div>
  );
}
