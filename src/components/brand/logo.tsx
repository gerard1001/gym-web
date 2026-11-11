import { Activity } from 'lucide-react';

import { cn } from '@/lib/utils';

/**
 * Placeholder mark until the real logo exists.
 * `inverse` is for dark brand surfaces (auth panel, sidebar).
 */
export function Logo({
  className,
  variant = 'default',
  compact = false,
}: {
  className?: string;
  variant?: 'default' | 'inverse';
  /** Mark only, no wordmark. */
  compact?: boolean;
}) {
  const inverse = variant === 'inverse';
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'grid size-9 shrink-0 place-items-center rounded-xl',
          inverse
            ? 'bg-pop-400 text-brand-950'
            : 'bg-brand-800 text-pop-400 dark:bg-pop-400 dark:text-brand-950',
        )}
      >
        <Activity className="size-5" strokeWidth={2.5} />
      </span>
      {compact ? null : (
        <span className={cn('text-h3 font-extrabold tracking-tight', inverse && 'text-white')}>
          Gym
          <span className={inverse ? 'text-pop-400' : 'text-brand-600 dark:text-pop-400'}>Desk</span>
        </span>
      )}
    </span>
  );
}
