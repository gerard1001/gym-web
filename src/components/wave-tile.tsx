import { cn } from '@/lib/utils';

import { WAVE_TONES, WaveBackdrop, type WaveShape, type WaveTone } from './wave-surface';

/**
 * A small count/amount tile on a soft tone with waves (Tasks, Expenses, Equipment…). Clickable
 * when `onClick` is given (e.g. to filter by it); `active` marks the current filter.
 */
export function WaveTile({
  label,
  value,
  tone = 'info',
  shape = 0,
  active,
  onClick,
  className,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  tone?: WaveTone;
  shape?: WaveShape;
  active?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  const { surface, ink } = WAVE_TONES[tone];
  const cls = cn(
    'relative isolate block w-full overflow-hidden rounded-2xl p-4 text-left',
    surface,
    onClick &&
      'transition-shadow hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
    active && 'ring-2 ring-ring',
    className,
  );
  const body = (
    <>
      <WaveBackdrop className={ink} shape={shape} />
      <p className={cn('truncate text-caption font-semibold', ink)}>{label}</p>
      <p className="mt-1 truncate text-h3 text-foreground tabular-nums">{value}</p>
    </>
  );
  return onClick ? (
    <button type="button" onClick={onClick} aria-pressed={active} className={cls}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}
