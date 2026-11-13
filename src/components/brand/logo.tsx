import localFont from 'next/font/local';

import { site } from '@/lib/site';
import { cn } from '@/lib/utils';

import { LogoMark, type LogoMarkVariant } from './logo-mark';
import styles from './wordmark.module.css';

const agrave = localFont({
  src: './fonts/AgravePro-Wordmark.woff2',
  weight: '400',
  style: 'normal',
  display: 'swap',
});

const SIZES = {
  sm: { mark: 'h-8', text: 'text-[1.7rem]', gap: 'gap-1.5' },
  md: {
    mark: 'h-8 min-[360px]:h-10',
    text: 'text-[1.7rem] min-[360px]:text-[2.125rem]',
    gap: 'gap-1.5 min-[360px]:gap-2',
  },
  lg: { mark: 'h-14', text: 'text-[3rem]', gap: 'gap-2.5' },
} as const;

/** Real Agrave Pro text: one ink colour for every letter; only the native i dot is accented. */
export function Wordmark({ inverse = false, className }: { inverse?: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        agrave.className,
        styles.wordmark,
        'inline-block leading-none font-normal whitespace-nowrap lowercase',
        inverse ? 'text-white' : 'text-brand-950 dark:text-white',
        className,
      )}
    >
      gymp<span className={styles.dottedI}>i</span>n
    </span>
  );
}

/** Wordmark plus its readable name (the styled lowercase text is hidden from screen readers). */
function NamedWordmark(props: { inverse?: boolean; className?: string }) {
  return (
    <>
      <Wordmark {...props} />
      <span className="sr-only">{site.name}</span>
    </>
  );
}

/**
 * Logo lockup: smooth mark + live text. `inverse` is for dark brand surfaces;
 * `compact` shows the mark only. Variants of the mark itself: <LogoMark>.
 */
export function Logo({
  className,
  variant = 'default',
  compact = false,
  size = 'md',
  mark,
}: {
  className?: string;
  variant?: 'default' | 'inverse';
  /** Mark only, no wordmark. */
  compact?: boolean;
  size?: keyof typeof SIZES;
  /** Override the mark variant (default: colour). */
  mark?: LogoMarkVariant;
}) {
  const s = SIZES[size];
  return (
    <span className={cn('inline-flex items-center', s.gap, className)}>
      <LogoMark
        variant={mark ?? (variant === 'inverse' ? 'inverse' : 'color')}
        className={s.mark}
        title={compact ? site.name : undefined}
      />
      {compact ? null : <NamedWordmark inverse={variant === 'inverse'} className={s.text} />}
    </span>
  );
}
