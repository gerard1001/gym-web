'use client';

import { ChevronLeft, ChevronRight, ImagePlus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useGymPageMutations } from '@/features/gym-page/queries';
import { errorMessage } from '@/lib/api/errors';
import type { GymPageEditor } from '@/shared';

const MAX_PHOTOS = 24;

/** Photos for the gym page: add several at once, caption, reorder (‹ ›), remove. */
export function PhotosSection({ editor }: { editor: GymPageEditor }) {
  const t = useTranslations('gymPage.photos');
  const m = useGymPageMutations();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const photos = [...editor.gallery].sort((a, b) => a.sortOrder - b.sortOrder);
  const room = MAX_PHOTOS - photos.length;

  const upload = async (files: FileList | null) => {
    const list = Array.from(files ?? []).slice(0, room);
    for (const [i, file] of list.entries()) {
      setUploading(list.length - i);
      try {
        await m.addPhoto.mutateAsync(file);
      } catch (e) {
        toast.error(`${file.name}: ${errorMessage(e)}`);
      }
    }
    setUploading(0);
    if (input.current) input.current.value = '';
  };

  const move = (index: number, by: -1 | 1) => {
    const ids = photos.map((p) => p.id);
    const [id] = ids.splice(index, 1);
    ids.splice(index + by, 0, id!);
    m.orderPhotos.mutate(ids, { onError: (e) => toast.error(errorMessage(e)) });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
        <CardDescription>{t('body', { count: photos.length, max: MAX_PHOTOS })}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => void upload(e.target.files)}
        />
        <Button
          variant="outline"
          disabled={room <= 0}
          loading={uploading > 0}
          onClick={() => input.current?.click()}
        >
          <ImagePlus data-icon="inline-start" />
          {uploading ? t('uploading', { count: uploading }) : t('add')}
        </Button>
        {photos.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((p, i) => (
              <li key={p.id} className="space-y-2">
                <div className="relative overflow-hidden rounded-xl bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element -- staff file URLs, already resized WebP */}
                  <img src={p.url} alt={p.caption ?? ''} className="aspect-[4/3] w-full object-cover" />
                  <div className="absolute inset-x-2 bottom-2 flex justify-between gap-1">
                    <span className="flex gap-1">
                      <Button
                        size="icon-sm"
                        variant="secondary"
                        aria-label={t('moveLeft')}
                        disabled={i === 0 || m.orderPhotos.isPending}
                        onClick={() => move(i, -1)}
                      >
                        <ChevronLeft />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="secondary"
                        aria-label={t('moveRight')}
                        disabled={i === photos.length - 1 || m.orderPhotos.isPending}
                        onClick={() => move(i, 1)}
                      >
                        <ChevronRight />
                      </Button>
                    </span>
                    <Button
                      size="icon-sm"
                      variant="secondary"
                      aria-label={t('remove')}
                      loading={m.removePhoto.isPending && m.removePhoto.variables === p.id}
                      onClick={() =>
                        m.removePhoto.mutate(p.id, { onError: (e) => toast.error(errorMessage(e)) })
                      }
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
                <Input
                  defaultValue={p.caption ?? ''}
                  placeholder={t('caption')}
                  aria-label={t('caption')}
                  maxLength={160}
                  onBlur={(e) => {
                    const caption = e.target.value.trim() || null;
                    if (caption !== p.caption)
                      m.captionPhoto.mutate(
                        { id: p.id, caption },
                        { onError: (err) => toast.error(errorMessage(err)) },
                      );
                  }}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-body text-muted-foreground">{t('empty')}</p>
        )}
      </CardContent>
    </Card>
  );
}
