import { cn } from '@/lib/utils';

/**
 * The GymPin mark, from the master drawing (docs/design-refs/pinlogo-smooth.svg, 1254 grid): an open
 * map pin with a cut in its rim, holding a dumbbell whose bar is a heartbeat with a see-through
 * channel, standing on a ring that lies on the ground. Paths are copied verbatim from the master;
 * scripts/generate-brand-assets.py uses the same paths for public/brand. Keep the two in step.
 *
 * The pin is open (no face), so whatever is behind shows through. Colours come from the palette
 * scales, so the mark follows the active colour scheme.
 *
 * Variants (see /ui-kit → Logo):
 * - `color`    pop pin, ink dumbbell and ground ring (both white in dark theme). Default.
 * - `inverse`  for dark surfaces: pop pin, white dumbbell and ground ring (sidebar, auth, hero).
 * - `reverse`  ink pin and dumbbell, pop ground ring. For pop-coloured or very light surfaces.
 * - `mono`     everything in one colour (currentColor). Print, stamps, overlays.
 * - `outline`  currentColor line drawing. Watermarks, empty states.
 * - `glyph`    the dumbbell-pulse only (currentColor). Tiny sizes, inline with text.
 * - `app`      the inverse mark on an ink rounded square. App icons, avatars, favicon.
 */
export type LogoMarkVariant = 'color' | 'inverse' | 'reverse' | 'mono' | 'outline' | 'glyph' | 'app';

/** Ground ring lying flat, thicker at the front; already open where the pin's tip passes. */
const RING =
  'M490 896 C401 910 339 943 339 982 C339 1038 467 1084 624 1084 C781 1084 908 1038 908 982 C908 943 846 910 758 896 L748 906 C803 919 839 940 839 965 C839 1003 743 1033 624 1033 C505 1033 409 1003 409 965 C409 940 445 919 500 906 Z';
/** The open pin: rim with the cut at the top right. */
const PIN =
  'M827.6190 243.2578 A344 348 0 0 0 279 523 C279 640 344 721 414 793 L609.65 994.81 C617.495 1002.9 630.505 1002.9 638.35 994.81 L835 793 C905 721 967 640 967 523 A344 348 0 0 0 880.6408 292.4082 C873.25 284.05 860.67 283.91 852.64 291.94 L832.84 311.74 C824.86 319.72 824.81 329.08 832.5640 337.9914 A279 282 0 1 1 778.0148 289.2114 C788.006 296.023 798.9 295.7 806.8 287.8 L825.3 269.3 C833.3 261.3 834.0190 248.0578 827.6190 243.2578 Z';
/** The two outer end caps. */
const CAPS =
  'M409 457 H412 A13 13 0 0 1 425 470 V586 A13 13 0 0 1 412 599 H409 A35 38 0 0 1 374 561 V495 A35 38 0 0 1 409 457 Z M843 457 H840 A13 13 0 0 0 827 470 V586 A13 13 0 0 0 840 599 H843 A35 38 0 0 0 878 561 V495 A35 38 0 0 0 843 457 Z';
/** Plates and bar, with the heartbeat channel as a hole (even-odd). */
const BAR =
  'M470 411 H476 C494 411 508 426 508 444 V496 H551 Q559 496 563 485 L600 390 C607 370 632 372 638 392 L665 505 Q673 496 684 496 H744 V444 C744 426 758 411 776 411 H782 C800 411 814 426 814 444 V612 C814 630 800 644 782 644 H776 C758 644 744 630 744 612 V565 H719 Q709 565 705 576 L668 663 C660 683 636 681 631 663 L605 557 Q600 565 589 565 H508 V612 C508 630 494 644 476 644 H470 C452 644 438 630 438 612 V444 C438 426 452 411 470 411 Z M501 518 H575 L611 436 C615 427 624 426 627 437 L659 568 L676 528 Q681 518 690 518 H751 Q756 518 756 523 V537 Q756 542 751 542 H697 L662 619 C658 629 648 628 646 619 L615 489 L595 532 Q591 542 580 542 H501 Q496 542 496 537 V523 Q496 518 501 518 Z';

/** The same geometry in a 3:4 viewport: standard 32/40/56px heights produce
 * exact 24/30/42px widths rather than a fraction of a display pixel. */
const VIEW = '270 160 705 940';

function Parts({ pin, ink, ring, inkClass }: { pin: string; ink: string; ring: string; inkClass?: string }) {
  return (
    <>
      <path d={RING} fill={ring} className={inkClass} />
      <path d={PIN} fill={pin} />
      <path d={CAPS} fill={ink} className={inkClass} />
      <path d={BAR} fill={ink} className={inkClass} fillRule="evenodd" />
    </>
  );
}

export function LogoMark({
  variant = 'color',
  className,
  title,
}: {
  variant?: LogoMarkVariant;
  className?: string;
  /** Accessible name; omit when a visible name sits next to it. */
  title?: string;
}) {
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true };
  const pop = 'var(--color-pop-400)';
  const ink = 'var(--color-brand-950)';

  if (variant === 'glyph') {
    return (
      <svg
        shapeRendering="geometricPrecision"
        viewBox="364 362 524 331"
        className={cn('h-6 w-auto shrink-0', className)}
        {...a11y}
      >
        <path d={CAPS} fill="currentColor" />
        <path d={BAR} fill="currentColor" fillRule="evenodd" />
      </svg>
    );
  }

  let body: React.ReactNode;
  if (variant === 'mono') {
    body = <Parts pin="currentColor" ink="currentColor" ring="currentColor" />;
  } else if (variant === 'outline') {
    body = (
      <g fill="none" stroke="currentColor" strokeWidth={14} strokeLinejoin="round">
        <path d={RING} />
        <path d={PIN} />
        <path d={CAPS} />
        <path d={BAR} />
      </g>
    );
  } else if (variant === 'reverse') {
    body = <Parts pin={ink} ink={ink} ring={pop} />;
  } else if (variant === 'inverse' || variant === 'app') {
    body = <Parts pin={pop} ink="#ffffff" ring="#ffffff" />;
  } else {
    // the open pin shows the page through it, so on a dark page the ink parts turn white
    body = <Parts pin={pop} ink={ink} ring={ink} inkClass="dark:fill-white" />;
  }

  if (variant === 'app') {
    return (
      <svg
        shapeRendering="geometricPrecision"
        viewBox="0 0 1254 1254"
        className={cn('size-9 shrink-0', className)}
        {...a11y}
      >
        <rect width="1254" height="1254" rx="284" fill={ink} />
        <g transform="translate(627 640) scale(0.78) translate(-622 -630)">{body}</g>
      </svg>
    );
  }

  return (
    <svg
      shapeRendering="geometricPrecision"
      viewBox={VIEW}
      className={cn('block h-10 w-auto shrink-0', className)}
      {...a11y}
    >
      {body}
    </svg>
  );
}
