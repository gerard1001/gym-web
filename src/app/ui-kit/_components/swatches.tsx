'use client';

import { Check } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

import { PALETTES } from '../_lib/palettes';
import { setPalette, useCssVar, usePalette } from '../_lib/use-palette';

/* ─── Palette comparison ─────────────────────────────────────────────────── */

export function PalettePicker() {
  const current = usePalette();
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {PALETTES.map((p) => {
        const active = current === p.id;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => setPalette(p.id)}
            aria-pressed={active}
            className={cn(
              'group flex flex-col overflow-hidden rounded-2xl bg-card text-left ring-1 ring-foreground/8 transition-shadow hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
              active && 'ring-2 ring-primary',
            )}
          >
            {/* mini preview drawn with the palette's own hexes, independent of the active palette */}
            <div className="space-y-3 p-4" style={{ background: p.preview.ground }}>
              <div
                className="flex items-center justify-between rounded-xl p-3"
                style={{ background: p.preview.brandDeep }}
              >
                <div>
                  <p className="text-[0.6875rem] font-semibold" style={{ color: p.preview.pop }}>
                    Monthly Standard
                  </p>
                  <p className="text-title font-extrabold text-white">RWF 30,000</p>
                </div>
                <span
                  className="rounded-full px-2 py-0.5 text-[0.6875rem] font-bold"
                  style={{ background: p.preview.pop, color: p.preview.brandDeep }}
                >
                  Popular
                </span>
              </div>
              <div className="flex gap-2">
                <span
                  className="rounded-lg px-3 py-1.5 text-xs font-bold"
                  style={{ background: p.preview.pop, color: p.preview.brandDeep }}
                >
                  + Add member
                </span>
                <span
                  className="rounded-lg px-3 py-1.5 text-xs font-bold text-white"
                  style={{ background: p.preview.brand }}
                >
                  Record payment
                </span>
              </div>
              <p className="text-xs" style={{ color: p.preview.neutral }}>
                412 active members ·{' '}
                <span className="font-bold" style={{ color: p.preview.brand }}>
                  ↑ 18 vs October
                </span>
              </p>
            </div>
            <div className="flex flex-1 flex-col gap-3 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-title">{p.name}</h3>
                <Badge variant={p.tag === 'Chosen' ? 'pop' : 'outline'}>{p.tag}</Badge>
              </div>
              <p className="text-caption text-muted-foreground">{p.summary}</p>
              <ul className="space-y-1.5 text-caption">
                {p.pros.map((x) => (
                  <li key={x} className="flex gap-2">
                    <span className="text-success" aria-hidden>
                      +
                    </span>
                    {x}
                  </li>
                ))}
                {p.cons.map((x) => (
                  <li key={x} className="flex gap-2 text-muted-foreground">
                    <span className="text-destructive" aria-hidden>
                      −
                    </span>
                    {x}
                  </li>
                ))}
              </ul>
              <span
                className={cn(
                  'mt-auto inline-flex items-center gap-1.5 pt-2 text-caption font-bold',
                  active ? 'text-link' : 'text-muted-foreground',
                )}
              >
                {active ? (
                  <>
                    <Check className="size-4" /> Applied to this page
                  </>
                ) : (
                  'Click to preview'
                )}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}

/* ─── Raw scales ─────────────────────────────────────────────────────────── */

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;

// Literal class names so Tailwind can see them.
const SCALE_BG: Record<'brand' | 'pop' | 'neutral', Record<(typeof STEPS)[number], string>> = {
  brand: {
    50: 'bg-brand-50',
    100: 'bg-brand-100',
    200: 'bg-brand-200',
    300: 'bg-brand-300',
    400: 'bg-brand-400',
    500: 'bg-brand-500',
    600: 'bg-brand-600',
    700: 'bg-brand-700',
    800: 'bg-brand-800',
    900: 'bg-brand-900',
    950: 'bg-brand-950',
  },
  pop: {
    50: 'bg-pop-50',
    100: 'bg-pop-100',
    200: 'bg-pop-200',
    300: 'bg-pop-300',
    400: 'bg-pop-400',
    500: 'bg-pop-500',
    600: 'bg-pop-600',
    700: 'bg-pop-700',
    800: 'bg-pop-800',
    900: 'bg-pop-900',
    950: 'bg-pop-950',
  },
  neutral: {
    50: 'bg-neutral-50',
    100: 'bg-neutral-100',
    200: 'bg-neutral-200',
    300: 'bg-neutral-300',
    400: 'bg-neutral-400',
    500: 'bg-neutral-500',
    600: 'bg-neutral-600',
    700: 'bg-neutral-700',
    800: 'bg-neutral-800',
    900: 'bg-neutral-900',
    950: 'bg-neutral-950',
  },
};

export function ScaleRow({
  scale,
  label,
  note,
  darkTextUntil,
}: {
  scale: 'brand' | 'pop' | 'neutral';
  label: string;
  note: string;
  /** Steps up to and including this one get dark text. */
  darkTextUntil: number;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 className="text-title">{label}</h3>
        <code className="text-caption text-muted-foreground">
          {scale}-50 … {scale}-950
        </code>
        <p className="w-full text-caption text-muted-foreground">{note}</p>
      </div>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-11">
        {STEPS.map((step) => (
          <Swatch
            key={step}
            name={`--${scale}-${step}`}
            step={step}
            className={SCALE_BG[scale][step]}
            dark={step > darkTextUntil}
          />
        ))}
      </div>
    </div>
  );
}

function Swatch({
  name,
  step,
  className,
  dark,
}: {
  name: string;
  step: number;
  className: string;
  dark: boolean;
}) {
  const value = useCssVar(name);
  return (
    <div className="space-y-1.5">
      <div
        className={cn(
          'flex h-16 items-end rounded-xl p-2 text-sm font-bold ring-1 ring-foreground/5 ring-inset',
          className,
          dark ? 'text-white' : 'text-neutral-950',
        )}
      >
        Aa
      </div>
      <div className="px-0.5 leading-tight">
        <p className="text-caption font-bold">{step}</p>
        <p className="font-mono text-[0.6875rem] text-muted-foreground uppercase">{value || ' '}</p>
      </div>
    </div>
  );
}

/* ─── Semantic tokens ────────────────────────────────────────────────────── */

const SURFACE_TOKENS = [
  { token: 'background', cls: 'bg-background text-foreground', use: 'Page ground' },
  { token: 'card', cls: 'bg-card text-card-foreground', use: 'Cards, inputs, popovers' },
  { token: 'muted', cls: 'bg-muted text-muted-foreground', use: 'Quiet fills, table headers' },
  { token: 'secondary', cls: 'bg-secondary text-secondary-foreground', use: 'Secondary buttons' },
  { token: 'accent', cls: 'bg-accent text-accent-foreground', use: 'Hover / focus in menus' },
  { token: 'primary', cls: 'bg-primary text-primary-foreground', use: 'Main action, active nav' },
  { token: 'pop', cls: 'bg-pop text-pop-foreground', use: 'Highlight action, selected' },
  { token: 'sidebar', cls: 'bg-sidebar text-sidebar-foreground', use: 'Dark app sidebar' },
] as const;

const STATUS_TOKENS = [
  {
    token: 'success',
    solid: 'bg-success',
    soft: 'bg-success-soft text-success-soft-foreground',
    use: 'Active, paid',
  },
  {
    token: 'warning',
    solid: 'bg-warning',
    soft: 'bg-warning-soft text-warning-soft-foreground',
    use: 'Expiring, partly paid',
  },
  {
    token: 'destructive',
    solid: 'bg-destructive',
    soft: 'bg-destructive-soft text-destructive-soft-foreground',
    use: 'Expired, unpaid, errors',
  },
  {
    token: 'info',
    solid: 'bg-info',
    soft: 'bg-info-soft text-info-soft-foreground',
    use: 'Starts soon, pending',
  },
  {
    token: 'upcoming',
    solid: 'bg-upcoming',
    soft: 'bg-upcoming-soft text-upcoming-soft-foreground',
    use: 'Coming soon',
  },
  {
    token: 'neutral',
    solid: 'bg-neutral-500',
    soft: 'bg-neutral-soft text-neutral-soft-foreground',
    use: 'Suspended, archived',
  },
] as const;

export function SemanticTokens() {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {SURFACE_TOKENS.map((t) => (
          <TokenTile key={t.token} token={t.token} cls={t.cls} use={t.use} />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {STATUS_TOKENS.map((t) => (
          <div
            key={t.token}
            className="flex items-center gap-3 rounded-xl bg-card p-3 ring-1 ring-foreground/8"
          >
            <span className={cn('size-10 shrink-0 rounded-lg', t.solid)} />
            <div className={cn('flex-1 rounded-lg px-3 py-2', t.soft)}>
              <p className="text-caption font-bold">{t.token}</p>
              <p className="text-[0.75rem] opacity-90">{t.use}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TokenTile({ token, cls, use }: { token: string; cls: string; use: string }) {
  const value = useCssVar(`--${token}`);
  return (
    <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/8">
      <div className={cn('flex h-20 items-end justify-between p-3 text-h3', cls)}>
        Aa
        <span className="font-mono text-[0.625rem] font-normal opacity-70">
          {value.startsWith('#') ? value : ''}
        </span>
      </div>
      <div className="p-3">
        <code className="text-caption font-bold">{token}</code>
        <p className="text-[0.75rem] text-muted-foreground">{use}</p>
      </div>
    </div>
  );
}
