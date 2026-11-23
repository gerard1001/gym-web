'use client';

import { type GymPhoto, PhotoGrid, PhotoHeader } from '@/components/gym-page/photo-gallery';

/** A generated picture (no real gym's photos in the kit): a gradient, a label, the given shape. */
function picture(w: number, h: number, from: string, to: string, label: string, banner = false) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>
<rect width="${w}" height="${h}" fill="url(#g)"/>
<text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-weight="800"
 font-size="${banner ? h * 0.28 : Math.min(w, h) * 0.09}" fill="#ffffff" fill-opacity="${banner ? 0.95 : 0.8}">${label}</text>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const PHOTOS: GymPhoto[] = [
  { url: picture(1800, 600, '#111827', '#1e5bb8', 'SUMMER SALE', true), caption: null, cover: true },
  {
    url: picture(1200, 800, '#334155', '#64748b', 'Gym floor'),
    caption: 'The weights area, open from 05:30',
  },
  { url: picture(800, 1200, '#7c2d12', '#ea580c', 'Boxing'), caption: 'Boxing ring' },
  { url: picture(1200, 900, '#14532d', '#22c55e', 'Studio'), caption: 'Group classes studio' },
  { url: picture(1600, 900, '#1e3a8a', '#60a5fa', 'Pool'), caption: null },
  { url: picture(1000, 1000, '#4c1d95', '#a78bfa', 'Sauna'), caption: 'Sauna, included in Premium' },
  { url: picture(1200, 800, '#78350f', '#f59e0b', 'Lockers'), caption: null },
];

/** The gym page's photos: a banner cover with six photos of different shapes. */
export function GalleryDemo() {
  return (
    <div className="space-y-10">
      <div className="rounded-2xl border bg-background p-4 sm:p-6">
        <PhotoHeader photos={PHOTOS} gymName="Kigali Fit" />
      </div>
      <div className="rounded-2xl border bg-background p-4 sm:p-6">
        <PhotoHeader photos={PHOTOS.slice(0, 1)} gymName="Banner only" />
      </div>
      <PhotoGrid photos={PHOTOS} gymName="Kigali Fit" />
    </div>
  );
}
