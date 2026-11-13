'use client';

import { CalendarClock, EyeOff, ImagePlus, Lock, Pencil, Pin, Plus, Trash2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useMe } from '@/features/auth/queries';
import type { GymPostStatusFilter } from '@/features/gym-page/api';
import { useGymPosts, usePostMutations } from '@/features/gym-page/queries';
import { errorMessage, isApiError } from '@/lib/api/errors';
import { formatDateTime, toLocalInput, zonedIso } from '@/lib/format';
import type { GymPageEditor, GymPostInfo, GymPostStatus } from '@/shared';

const FILTERS = ['all', 'published', 'scheduled', 'draft', 'expired', 'hidden'] as const;
const MAX_IMAGES = 4;

const STATUS_TONE: Record<GymPostStatus, 'success' | 'info' | 'neutral' | 'warning' | 'destructive'> = {
  PUBLISHED: 'success',
  SCHEDULED: 'info',
  DRAFT: 'neutral',
  EXPIRED: 'warning',
  HIDDEN: 'destructive',
};

/** Posts on the gym page (and members-only ones on the member page). */
export function PostsSection({ editor }: { editor: GymPageEditor }) {
  const t = useTranslations('gymPage.posts');
  const { data: me } = useMe();
  const tz = me?.tenant?.timezone ?? 'Africa/Kigali';
  const [filter, setFilter] = useState<GymPostStatusFilter>('all');
  const { data, isPending } = useGymPosts(filter);
  const m = usePostMutations();
  const [editing, setEditing] = useState<GymPostInfo | 'new' | null>(null);
  const counts: Partial<Record<(typeof FILTERS)[number], number>> = {
    published: editor.posts.published,
    scheduled: editor.posts.scheduled,
    draft: editor.posts.drafts,
    hidden: editor.posts.hidden,
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <ToggleGroup
          type="single"
          variant="outline"
          className="flex-wrap"
          value={filter}
          onValueChange={(v) => v && setFilter(v as GymPostStatusFilter)}
        >
          {FILTERS.map((f) => (
            <ToggleGroupItem key={f} value={f} className="px-3">
              {t(`filters.${f}`)}
              {counts[f] ? <span className="text-muted-foreground tabular-nums">{counts[f]}</span> : null}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Button className="ml-auto" onClick={() => setEditing('new')}>
          <Plus data-icon="inline-start" /> {t('new')}
        </Button>
      </div>

      {isPending || !data ? (
        <Skeleton className="h-48 rounded-2xl" />
      ) : !data.items.length ? (
        <Card>
          <CardContent className="py-10 text-center text-body text-muted-foreground">
            {t('empty')}
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
          {data.items.map((p) => (
            <li key={p.id}>
              <Card className="py-0">
                <CardContent className="space-y-2 p-4">
                  <div className="flex flex-wrap items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 font-semibold">
                        {p.pinned ? <Pin className="size-4 text-pop" aria-label={t('pinned')} /> : null}
                        {p.title}
                      </p>
                      <p className="text-caption text-muted-foreground">
                        {p.status === 'SCHEDULED' && p.publishAt
                          ? t('scheduledFor', { when: formatDateTime(p.publishAt, tz) })
                          : p.publishAt
                            ? t('publishedOn', { when: formatDateTime(p.publishAt, tz) })
                            : t('notPublished')}
                        {p.expiresAt ? ` · ${t('until', { when: formatDateTime(p.expiresAt, tz) })}` : ''}
                      </p>
                    </div>
                    {p.visibility === 'MEMBERS' ? (
                      <Badge variant="secondary">
                        <Lock data-icon="inline-start" /> {t('membersOnly')}
                      </Badge>
                    ) : null}
                    <Badge variant={STATUS_TONE[p.status]}>{t(`statuses.${p.status}`)}</Badge>
                  </div>
                  {p.status === 'HIDDEN' && p.hiddenReason ? (
                    <Alert variant="destructive">
                      <EyeOff />
                      <AlertDescription>{t('hiddenBy', { reason: p.hiddenReason })}</AlertDescription>
                    </Alert>
                  ) : null}
                  {/* plain text: line breaks kept, never HTML */}
                  <p className="line-clamp-3 text-body whitespace-pre-line">{p.body}</p>
                  {p.images.length ? (
                    <div className="flex gap-2">
                      {p.images.map((img) => (
                        // eslint-disable-next-line @next/next/no-img-element -- staff file URLs, resized WebP
                        <img
                          key={img.name}
                          src={img.url}
                          alt=""
                          className="size-16 rounded-lg object-cover"
                        />
                      ))}
                    </div>
                  ) : null}
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setEditing(p)}>
                      <Pencil data-icon="inline-start" /> {t('edit')}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      loading={m.remove.isPending && m.remove.variables === p.id}
                      onClick={() =>
                        m.remove.mutate(p.id, {
                          onSuccess: () => toast.success(t('deleted')),
                          onError: (e) => toast.error(errorMessage(e)),
                        })
                      }
                    >
                      <Trash2 data-icon="inline-start" /> {t('delete')}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
      {editing ? (
        <PostDialog
          post={editing === 'new' ? null : editing}
          timeZone={tz}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </div>
  );
}

type When = 'now' | 'schedule' | 'draft';

function PostDialog({
  post,
  timeZone,
  onClose,
}: {
  post: GymPostInfo | null;
  timeZone: string;
  onClose: () => void;
}) {
  const t = useTranslations('gymPage.posts');
  const tc = useTranslations('common');
  const m = usePostMutations();
  const fileInput = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState(post?.title ?? '');
  const [body, setBody] = useState(post?.body ?? '');
  const [membersOnly, setMembersOnly] = useState(post?.visibility === 'MEMBERS');
  const [pinned, setPinned] = useState(post?.pinned ?? false);
  const [when, setWhen] = useState<When>(
    !post || post.status === 'PUBLISHED' || post.status === 'EXPIRED' || post.status === 'HIDDEN'
      ? 'now'
      : post.status === 'SCHEDULED'
        ? 'schedule'
        : 'draft',
  );
  const [publishAt, setPublishAt] = useState(post?.publishAt ? toLocalInput(post.publishAt, timeZone) : '');
  const [expiresAt, setExpiresAt] = useState(post?.expiresAt ? toLocalInput(post.expiresAt, timeZone) : '');
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [images, setImages] = useState(post?.images ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const room = MAX_IMAGES - images.length - newFiles.length;
  const valid = title.trim().length >= 2 && body.trim().length >= 1 && (when !== 'schedule' || !!publishAt);

  const save = async () => {
    setBusy(true);
    setError(null);
    const values = {
      title: title.trim(),
      body: body.trim(),
      visibility: membersOnly ? ('MEMBERS' as const) : ('PUBLIC' as const),
      pinned,
      publishAt:
        when === 'draft'
          ? null
          : when === 'schedule'
            ? zonedIso(publishAt, timeZone)
            : post?.publishAt && post.status === 'PUBLISHED'
              ? post.publishAt
              : new Date().toISOString(),
      expiresAt: expiresAt ? zonedIso(expiresAt, timeZone) : null,
    };
    try {
      const saved = post
        ? await m.update.mutateAsync({ id: post.id, body: values })
        : await m.create.mutateAsync(values);
      for (const file of newFiles) await m.addImage.mutateAsync({ id: saved.id, file });
      toast.success(
        when === 'draft' ? t('savedDraft') : when === 'schedule' ? t('savedScheduled') : t('savedPublished'),
      );
      onClose();
    } catch (e) {
      setError(isApiError(e) ? (Object.values(e.fieldErrors)[0] ?? errorMessage(e)) : errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={post ? t('editTitle') : t('newTitle')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button disabled={!valid} loading={busy} onClick={() => void save()}>
            {when === 'draft' ? t('saveDraft') : when === 'schedule' ? t('schedule') : t('publish')}
          </Button>
        </>
      }
    >
      <div className="-mx-1 max-h-[65dvh] space-y-4 overflow-y-auto px-1 pb-1">
        <Field>
          <FieldLabel htmlFor="post-title">{t('postTitle')}</FieldLabel>
          <Input id="post-title" maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="post-body">{t('postBody')}</FieldLabel>
          <Textarea
            id="post-body"
            rows={6}
            maxLength={5000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <FieldDescription>{t('postBodyHint')}</FieldDescription>
        </Field>

        <Field>
          <FieldLabel>{t('photos', { max: MAX_IMAGES })}</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {images.map((img) => (
              <span key={img.name} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- staff file URL */}
                <img src={img.url} alt="" className="size-20 rounded-lg object-cover" />
                <button
                  type="button"
                  aria-label={t('removePhoto')}
                  className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full bg-foreground text-background"
                  onClick={() =>
                    post &&
                    m.removeImage.mutate(
                      { id: post.id, name: img.name },
                      {
                        onSuccess: (p) => setImages(p.images),
                        onError: (e) => toast.error(errorMessage(e)),
                      },
                    )
                  }
                >
                  <X className="size-3.5" />
                </button>
              </span>
            ))}
            {newFiles.map((f, i) => (
              <span key={`${f.name}-${i}`} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
                <img
                  src={URL.createObjectURL(f)}
                  alt=""
                  className="size-20 rounded-lg object-cover opacity-80"
                />
                <button
                  type="button"
                  aria-label={t('removePhoto')}
                  className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full bg-foreground text-background"
                  onClick={() => setNewFiles((l) => l.filter((_, j) => j !== i))}
                >
                  <X className="size-3.5" />
                </button>
              </span>
            ))}
            {room > 0 ? (
              <>
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => {
                    const picked = Array.from(e.target.files ?? []).slice(0, room);
                    setNewFiles((l) => [...l, ...picked]);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="grid size-20 place-items-center rounded-lg border-2 border-dashed text-muted-foreground hover:bg-muted"
                  aria-label={t('addPhoto')}
                >
                  <ImagePlus className="size-5" />
                </button>
              </>
            ) : null}
          </div>
        </Field>

        <div className="space-y-3">
          <label className="flex items-start gap-3">
            <Switch checked={membersOnly} onCheckedChange={setMembersOnly} className="mt-0.5" />
            <span>
              <span className="block font-semibold">{t('membersOnly')}</span>
              <span className="block text-caption text-muted-foreground">{t('membersOnlyHint')}</span>
            </span>
          </label>
          <label className="flex items-start gap-3">
            <Switch checked={pinned} onCheckedChange={setPinned} className="mt-0.5" />
            <span>
              <span className="block font-semibold">{t('pin')}</span>
              <span className="block text-caption text-muted-foreground">{t('pinHint')}</span>
            </span>
          </label>
        </div>

        <Field>
          <FieldLabel>{t('when')}</FieldLabel>
          <ToggleGroup
            type="single"
            variant="outline"
            className="flex-wrap"
            value={when}
            onValueChange={(v) => v && setWhen(v as When)}
          >
            <ToggleGroupItem value="now" className="px-3">
              {t('whenNow')}
            </ToggleGroupItem>
            <ToggleGroupItem value="schedule" className="px-3">
              <CalendarClock data-icon="inline-start" /> {t('whenSchedule')}
            </ToggleGroupItem>
            <ToggleGroupItem value="draft" className="px-3">
              {t('whenDraft')}
            </ToggleGroupItem>
          </ToggleGroup>
          {when === 'schedule' ? (
            <Input
              type="datetime-local"
              aria-label={t('whenSchedule')}
              value={publishAt}
              onChange={(e) => setPublishAt(e.target.value)}
              className="mt-2 w-60"
            />
          ) : null}
        </Field>
        <Field>
          <FieldLabel htmlFor="post-expires">{t('expires')}</FieldLabel>
          <Input
            id="post-expires"
            type="datetime-local"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
            className="w-60"
          />
          <FieldDescription>{t('expiresHint')}</FieldDescription>
        </Field>
        <FormError message={error ?? undefined} />
      </div>
    </ResponsiveDialog>
  );
}
