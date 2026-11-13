import { Download } from 'lucide-react';
import Image from 'next/image';

import { Logo, Wordmark } from '@/components/brand/logo';
import { LogoMark, type LogoMarkVariant } from '@/components/brand/logo-mark';
import { cn } from '@/lib/utils';

const MARKS: { variant: LogoMarkVariant; name: string; use: string }[] = [
  { variant: 'color', name: 'Colour', use: 'Default; dumbbell and ring turn white in dark theme' },
  { variant: 'inverse', name: 'On dark', use: 'Sidebar, auth panel, home hero' },
  { variant: 'reverse', name: 'Reverse', use: 'On pop or very light surfaces' },
  { variant: 'mono', name: 'Mono', use: 'One-colour print, stamps, overlays' },
  { variant: 'outline', name: 'Outline', use: 'Watermarks, empty states' },
  { variant: 'glyph', name: 'Glyph', use: 'Tiny sizes, inline with text' },
  { variant: 'app', name: 'App icon', use: 'Home screen, avatars, social' },
];

const FILES = [
  ['logo-horizontal-light.svg', 'Logo · light background'],
  ['logo-horizontal-dark.svg', 'Logo · dark background'],
  ['logo-stacked-light.svg', 'Stacked logo · light'],
  ['logo-stacked-dark.svg', 'Stacked logo · dark'],
  ['mark.svg', 'Mark · colour'],
  ['mark-inverse.svg', 'Mark · on dark'],
  ['mark-reverse.svg', 'Mark · reverse'],
  ['mark-mono-dark.svg', 'Mark · mono dark'],
  ['mark-mono-white.svg', 'Mark · mono white'],
  ['mark-outline-dark.svg', 'Mark · outline'],
  ['mark-glyph-dark.svg', 'Mark · glyph'],
  ['app-icon.svg', 'App icon'],
  ['favicon.svg', 'Favicon · Tangerine, transparent'],
  ['favicon-white.svg', 'Favicon · white alternative'],
  ['favicon-black.svg', 'Favicon · black alternative'],
  ['favicon-adaptive.svg', 'Favicon · adaptive alternative'],
  ['logo-horizontal-dark-sun.svg', 'Logo · Sky & Sun'],
  ['logo-horizontal-dark-sky.svg', 'Logo · Sky & Navy'],
  ['app-icon-sun.svg', 'App icon · Sky & Sun'],
] as const;

/** The logo in every variant, on light and dark, following the palette switcher above. */
export function BrandShowcase() {
  return (
    <div className="space-y-8">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex min-h-36 items-center justify-center rounded-2xl bg-card p-8 ring-1 ring-foreground/8">
          <Logo size="lg" />
        </div>
        <div className="flex min-h-36 items-center justify-center rounded-2xl bg-brand-950 p-8">
          <Logo size="lg" variant="inverse" />
        </div>
      </div>

      <div className="space-y-3">
        <p className="overline">Browser favicon</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {(['light', 'dark'] as const).map((scheme) => (
            <div
              key={scheme}
              style={{ colorScheme: scheme }}
              className={cn(
                'space-y-3 rounded-2xl p-6',
                scheme === 'light' ? 'bg-neutral-50 text-brand-950' : 'bg-brand-950 text-white',
              )}
            >
              <div className="flex items-center gap-6" aria-hidden>
                {[16, 24, 32, 64].map((size) => (
                  <Image key={size} src="/brand/favicon.svg" alt="" width={size} height={size} unoptimized />
                ))}
              </div>
              <p className="text-caption">
                {scheme === 'light' ? 'Light browser theme' : 'Dark browser theme'}
              </p>
            </div>
          ))}
        </div>
        <p className="text-caption text-muted-foreground">
          The transparent Tangerine favicon stays the same in both themes. White and black alternatives are
          also available below.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {MARKS.map((m) => (
          <div key={m.variant} className="space-y-2">
            <div className="grid grid-cols-2 overflow-hidden rounded-2xl ring-1 ring-foreground/8">
              <div className="grid place-items-center bg-card py-6 text-brand-950">
                <LogoMark variant={m.variant} className="h-14" />
              </div>
              <div className="grid place-items-center bg-brand-950 py-6 text-white">
                <LogoMark variant={m.variant === 'color' ? 'inverse' : m.variant} className="h-14" />
              </div>
            </div>
            <p className="text-body font-semibold">{m.name}</p>
            <p className="text-caption text-muted-foreground">{m.use}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-8 rounded-2xl bg-card p-6 ring-1 ring-foreground/8">
        <Logo size="sm" />
        <Logo size="md" />
        <Logo size="lg" />
        <Logo compact />
        <Wordmark className="text-[2rem]" />
      </div>

      <div className="space-y-2">
        <p className="overline">Files</p>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {FILES.map(([file, label]) => (
            <li key={file}>
              <a
                href={`/brand/${file}`}
                download
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-body ring-1 ring-foreground/8 hover:bg-muted/50"
              >
                <Download className="size-4 text-muted-foreground" />
                <span className="flex-1 truncate">{label}</span>
                <span className="text-caption text-muted-foreground">{file}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="text-caption text-muted-foreground">
          The live wordmark uses locally hosted Agrave Pro Regular, with one colour for all letters and a
          pop-coloured dot on the i. Downloadable SVGs use matching outlines, so no font install is needed.
        </p>
      </div>
    </div>
  );
}
