'use client';

import { CircleHelp } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

/**
 * A small "?" next to a label or title that isn't self-explanatory. A popover, not a tooltip, so
 * it opens with a tap on phones too. Keep the text short: what it does, and when to use it.
 */
export function HelpTip({ children, className }: { children: React.ReactNode; className?: string }) {
  const t = useTranslations('common');
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={t('help')}
          className={cn(
            'inline-grid size-5 shrink-0 place-items-center rounded-full align-middle text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
            className,
          )}
          // Inside a <label>, a click would also toggle the control the label belongs to.
          onClick={(e) => e.stopPropagation()}
        >
          <CircleHelp className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent side="top" className="w-72 text-body font-normal whitespace-pre-line">
        {children}
      </PopoverContent>
    </Popover>
  );
}
