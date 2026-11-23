'use client';

import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

export type GymPhoto = {
  url: string;
  caption: string | null;
  /** The page's cover: often a promo banner, so it is shown whole, never cropped. */
  cover?: boolean;
};

const still = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A photo shown whole on a blurred, enlarged copy of itself: a wide promo banner and a tall photo
 * both fit any box without being cut. For covers and the large tile; small tiles use `cover`.
 */
function Whole({ photo, alt, className }: { photo: GymPhoto; alt: string; className?: string }) {
  return (
    <span className={cn('relative block overflow-hidden bg-muted', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the blurred backdrop */}
      <img
        src={photo.url}
        alt=""
        aria-hidden
        className="absolute inset-0 size-full scale-110 object-cover opacity-70 blur-2xl"
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- resized WebP from the API */}
      <img src={photo.url} alt={alt} className="relative size-full object-contain" />
    </span>
  );
}

/**
 * The top of a gym's page. Large screens: a mosaic (one large photo, up to four small); phones: a
 * strip to swipe through, with a counter. Any photo opens the viewer at that photo.
 */
export function PhotoHeader({ photos, gymName }: { photos: GymPhoto[]; gymName: string }) {
  const t = useTranslations('site.gym.gallery');
  const [open, setOpen] = useState<number | null>(null);
  const [shown, setShown] = useState(0);
  if (!photos.length) return null;
  const [first, ...rest] = photos;
  const small = rest.slice(0, 4);
  const alt = (i: number) => photos[i]!.caption ?? t('alt', { name: gymName, n: i + 1 });

  return (
    <>
      {/* phones: swipe through every photo */}
      <div className="relative -mx-4 mt-4 sm:hidden">
        <ul
          className="flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto [&::-webkit-scrollbar]:hidden"
          onScroll={(e) => {
            const el = e.currentTarget;
            setShown(Math.round(el.scrollLeft / el.clientWidth));
          }}
          aria-label={t('label', { name: gymName })}
        >
          {photos.map((p, i) => (
            <li key={p.url} className="w-full shrink-0 snap-center">
              <button
                type="button"
                onClick={() => setOpen(i)}
                className="block w-full"
                aria-label={t('open', { n: i + 1 })}
              >
                {p.cover ? (
                  <Whole photo={p} alt={alt(i)} className="h-60 w-full" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- resized WebP from the API
                  <img
                    src={p.url}
                    alt={alt(i)}
                    loading={i ? 'lazy' : undefined}
                    className="h-60 w-full object-cover"
                  />
                )}
              </button>
            </li>
          ))}
        </ul>
        {photos.length > 1 ? (
          <span className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-black/60 px-2.5 py-1 text-[0.6875rem] font-semibold text-white tabular-nums">
            {shown + 1} / {photos.length}
          </span>
        ) : null}
      </div>

      {/* larger screens: a mosaic */}
      <div
        className={cn(
          'relative mt-4 hidden h-80 gap-2 overflow-hidden rounded-2xl sm:grid lg:h-[22rem]',
          small.length ? 'grid-cols-4 grid-rows-2' : 'grid-cols-1',
        )}
      >
        <button
          type="button"
          onClick={() => setOpen(0)}
          aria-label={t('open', { n: 1 })}
          className={cn('group relative overflow-hidden', small.length && 'col-span-2 row-span-2')}
        >
          {first!.cover || !small.length ? (
            <Whole photo={first!} alt={alt(0)} className="size-full" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- resized WebP from the API
            <img src={first!.url} alt={alt(0)} className="size-full object-cover" />
          )}
          <span
            className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/10"
            aria-hidden
          />
        </button>
        {small.map((p, j) => {
          const i = j + 1;
          // fill the grid when there are fewer than four small photos
          const wide = small.length < 4 && j === small.length - 1 && small.length !== 2;
          const tall = small.length === 1;
          return (
            <button
              key={p.url}
              type="button"
              onClick={() => setOpen(i)}
              aria-label={t('open', { n: i + 1 })}
              className={cn('group relative overflow-hidden', wide && 'col-span-2', tall && 'row-span-2')}
            >
              {p.cover ? (
                <Whole photo={p} alt={alt(i)} className="size-full" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- resized WebP from the API
                <img
                  src={p.url}
                  alt={alt(i)}
                  className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
                />
              )}
              <span
                className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/10"
                aria-hidden
              />
            </button>
          );
        })}
        {photos.length > 1 ? (
          <button
            type="button"
            onClick={() => setOpen(0)}
            className="absolute right-3 bottom-3 inline-flex h-9 items-center gap-1.5 rounded-lg border bg-card px-3 text-sm font-semibold shadow-md hover:bg-muted"
          >
            <Images className="size-4" aria-hidden /> {t('showAll', { count: photos.length })}
          </button>
        ) : null}
      </div>

      <PhotoViewer photos={photos} gymName={gymName} index={open} onClose={() => setOpen(null)} />
    </>
  );
}

/** The Photos tab: every photo at its own shape, in columns, captions under; opens the viewer. */
export function PhotoGrid({ photos, gymName }: { photos: GymPhoto[]; gymName: string }) {
  const t = useTranslations('site.gym.gallery');
  const [open, setOpen] = useState<number | null>(null);
  if (!photos.length) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-h3">{t('title', { count: photos.length })}</h2>
      <ul className="columns-2 gap-3 sm:columns-3 lg:columns-4">
        {photos.map((p, i) => (
          <li key={p.url} className="mb-3 break-inside-avoid">
            <figure>
              <button
                type="button"
                onClick={() => setOpen(i)}
                aria-label={t('open', { n: i + 1 })}
                className="group block w-full overflow-hidden rounded-xl bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- resized WebP from the API */}
                <img
                  src={p.url}
                  alt={p.caption ?? t('alt', { name: gymName, n: i + 1 })}
                  loading="lazy"
                  className="w-full transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
                />
              </button>
              {p.caption ? (
                <figcaption className="mt-1.5 text-caption text-muted-foreground">{p.caption}</figcaption>
              ) : null}
            </figure>
          </li>
        ))}
      </ul>
      <PhotoViewer photos={photos} gymName={gymName} index={open} onClose={() => setOpen(null)} />
    </section>
  );
}

/**
 * Full-screen viewer: swipe (phones) or arrows and keys (computers) between photos, a caption and
 * a counter on top, thumbnails below. The track is a scroll-snap row, so swiping is native.
 */
function PhotoViewer({
  photos,
  gymName,
  index,
  onClose,
}: {
  photos: GymPhoto[];
  gymName: string;
  index: number | null;
  onClose: () => void;
}) {
  const t = useTranslations('site.gym.gallery');
  const track = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  const go = (i: number, smooth = true) => {
    const el = track.current;
    if (!el) return;
    const next = Math.max(0, Math.min(photos.length - 1, i));
    el.scrollTo({ left: next * el.clientWidth, behavior: smooth && !still() ? 'smooth' : 'auto' });
    setAt(next);
  };
  // open at the photo that was tapped
  useEffect(() => {
    if (index === null) return;
    const id = requestAnimationFrame(() => go(index, false));
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when (re)opened
  }, [index]);
  const photo = photos[at];

  return (
    <Dialog open={index !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="flex h-dvh max-h-dvh w-screen max-w-none flex-col gap-0 rounded-none border-0 bg-black p-0 text-white sm:max-w-none"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(at + 1);
          else if (e.key === 'ArrowLeft') go(at - 1);
        }}
      >
        <div className="flex items-center gap-3 px-4 py-3">
          <DialogTitle className="min-w-0 flex-1 truncate text-sm font-semibold text-white">
            {gymName}
            <span className="ml-2 font-normal text-white/60 tabular-nums">
              {at + 1} / {photos.length}
            </span>
          </DialogTitle>
          <DialogDescription className="sr-only">{t('viewerHint')}</DialogDescription>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="grid size-10 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="relative min-h-0 flex-1">
          <ul
            ref={track}
            className="flex size-full snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto [&::-webkit-scrollbar]:hidden"
            onScroll={(e) => {
              const el = e.currentTarget;
              const i = Math.round(el.scrollLeft / el.clientWidth);
              if (i !== at) setAt(i);
            }}
          >
            {photos.map((p, i) => (
              <li
                key={p.url}
                className="flex size-full shrink-0 snap-center items-center justify-center px-2 sm:px-16"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- resized WebP from the API */}
                <img
                  src={p.url}
                  alt={p.caption ?? t('alt', { name: gymName, n: i + 1 })}
                  loading={Math.abs(i - at) > 1 ? 'lazy' : undefined}
                  className="max-h-full max-w-full object-contain select-none"
                  draggable={false}
                />
              </li>
            ))}
          </ul>
          {at > 0 ? (
            <button
              type="button"
              onClick={() => go(at - 1)}
              aria-label={t('previous')}
              className="absolute top-1/2 left-3 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/20 sm:grid"
            >
              <ChevronLeft className="size-6" />
            </button>
          ) : null}
          {at < photos.length - 1 ? (
            <button
              type="button"
              onClick={() => go(at + 1)}
              aria-label={t('next')}
              className="absolute top-1/2 right-3 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/20 sm:grid"
            >
              <ChevronRight className="size-6" />
            </button>
          ) : null}
        </div>

        <div className="space-y-3 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <p className="min-h-5 text-center text-sm text-white/80">{photo?.caption ?? ''}</p>
          {photos.length > 1 ? (
            <ul className="mx-auto flex max-w-full [scrollbar-width:none] gap-2 overflow-x-auto sm:justify-center [&::-webkit-scrollbar]:hidden">
              {photos.map((p, i) => (
                <li key={p.url} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => go(i)}
                    aria-label={t('open', { n: i + 1 })}
                    aria-current={i === at}
                    className={cn(
                      'block size-14 overflow-hidden rounded-lg ring-2 transition-[opacity,box-shadow]',
                      i === at ? 'opacity-100 ring-white' : 'opacity-50 ring-transparent hover:opacity-80',
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- resized WebP from the API */}
                    <img src={p.url} alt="" loading="lazy" className="size-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
