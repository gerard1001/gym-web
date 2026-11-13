import { cn } from '@/lib/utils';

export type WaveTone =
  'info' | 'success' | 'warning' | 'destructive' | 'upcoming' | 'neutral' | 'muted' | 'brand';

/** Wave shapes: 0 = rolling bands from the right, 1 = a low swell from the bottom, 2 = steep narrow bands. */
export type WaveShape = 0 | 1 | 2;

const SHAPES: Record<WaveShape, [string, string]> = {
  0: [
    'M170 0C140 60 215 105 185 170C155 235 225 280 205 340C195 370 225 390 235 400H400V0Z',
    'M255 0C230 55 290 100 262 162C236 222 300 262 284 322C274 360 300 384 318 400H400V0Z',
  ],
  1: [
    'M0 250C60 215 120 285 190 250C260 215 320 270 400 230V400H0Z',
    'M0 320C70 290 140 345 210 315C280 285 340 330 400 300V400H0Z',
  ],
  2: [
    'M230 0C205 70 265 120 240 200C215 280 270 330 255 400H400V0Z',
    'M310 0C290 80 340 130 318 210C296 290 345 340 330 400H400V0Z',
  ],
};

/** Soft fill + the colour the waves (and accents) are drawn in, per tone. Tokens only. */
export const WAVE_TONES: Record<WaveTone, { surface: string; ink: string }> = {
  info: { surface: 'bg-info-soft', ink: 'text-info-soft-foreground' },
  success: { surface: 'bg-success-soft', ink: 'text-success-soft-foreground' },
  warning: { surface: 'bg-warning-soft', ink: 'text-warning-soft-foreground' },
  destructive: { surface: 'bg-destructive-soft', ink: 'text-destructive-soft-foreground' },
  upcoming: { surface: 'bg-upcoming-soft', ink: 'text-upcoming-soft-foreground' },
  neutral: { surface: 'bg-neutral-soft', ink: 'text-neutral-soft-foreground' },
  // quieter than neutral: for things that no longer count (e.g. void expenses)
  muted: { surface: 'bg-muted', ink: 'text-muted-foreground' },
  // dark brand panel (e.g. the check-in banner): white waves
  brand: { surface: 'bg-brand-900 text-white', ink: 'text-white' },
};

/**
 * Two layered wavy bands, drawn in `currentColor` at low opacity. Put it first inside a
 * `relative isolate overflow-hidden` box and set the colour with `WAVE_TONES[tone].ink` (or any
 * text colour). Decorative only.
 *
 * The waves keep their natural proportions: drawn a touch wider than tall, at least 17rem high,
 * centred vertically against one side, and the box crops the rest. So a short, wide banner shows
 * relaxed waves instead of squashed ones. `side="left"` mirrors them onto the left edge.
 */
export function WaveBackdrop({
  className,
  strength = 1,
  side = 'right',
  shape = 0,
}: {
  className?: string;
  strength?: number;
  side?: 'left' | 'right';
  shape?: WaveShape;
}) {
  const [back, front] = SHAPES[shape];
  return (
    <svg
      aria-hidden
      viewBox="0 0 400 400"
      // 10% wider than tall: the waves sit a little flatter than a square would draw them
      preserveAspectRatio="none"
      className={cn(
        'pointer-events-none absolute top-1/2 -z-10 aspect-[11/10] h-[max(100%,17rem)] w-auto -translate-y-1/2',
        side === 'right' ? 'right-0' : 'left-0 -scale-x-100',
        className,
      )}
    >
      <path d={back} fill="currentColor" opacity={0.07 * strength} />
      <path d={front} fill="currentColor" opacity={0.09 * strength} />
    </svg>
  );
}
