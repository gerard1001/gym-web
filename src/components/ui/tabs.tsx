'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tabs as TabsPrimitive } from 'radix-ui';

function Tabs({
  className,
  orientation = 'horizontal',
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      className={cn('group/tabs flex gap-2 data-horizontal:flex-col', className)}
      {...props}
    />
  );
}

const tabsListVariants = cva(
  'group/tabs-list inline-flex w-fit items-center justify-center rounded-lg p-[3px] text-muted-foreground group-data-horizontal/tabs:h-8 pointer-coarse:group-data-horizontal/tabs:h-11 group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col data-[variant=line]:rounded-none',
  {
    variants: {
      variant: {
        default: 'bg-muted',
        line: 'gap-1 bg-transparent',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

/**
 * The tab strip. When the tabs don't fit (phones, long lists) it scrolls sideways with no visible
 * scrollbar; a faded edge with an arrow shows there is more on that side (tap it to scroll), and
 * the selected tab is kept in view.
 */
function TabsList({
  className,
  variant = 'default',
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> & VariantProps<typeof tabsListVariants>) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [more, setMore] = React.useState({ left: false, right: false });

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      setMore({ left: el.scrollLeft > 2, right: el.scrollLeft < max - 2 });
    };
    // keep the selected tab (by tap or arrow keys) fully visible
    const reveal = (e: Event) =>
      (e.target as HTMLElement).closest?.('[data-slot="tabs-trigger"]')?.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
      });
    el.querySelector('[data-slot="tabs-trigger"][data-state="active"]')?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
    });
    update();
    el.addEventListener('scroll', update, { passive: true });
    el.addEventListener('focusin', reveal);
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      el.removeEventListener('focusin', reveal);
      ro.disconnect();
    };
  }, []);

  const nudge = (dir: 1 | -1) =>
    ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.6, behavior: 'smooth' });
  const fade = variant === 'line' ? 'from-background' : 'from-muted';
  const edge =
    'absolute inset-y-0 z-10 flex w-9 items-center text-muted-foreground transition-opacity hover:text-foreground';

  return (
    <div className="relative max-w-full min-w-0 self-start">
      <TabsPrimitive.List
        ref={ref}
        data-slot="tabs-list"
        data-variant={variant}
        className={cn(
          tabsListVariants({ variant }),
          // sideways scrolling without a scrollbar (horizontal tabs only)
          'max-w-full [scrollbar-width:none] group-data-horizontal/tabs:justify-start group-data-horizontal/tabs:overflow-x-auto [&::-webkit-scrollbar]:hidden',
          className,
        )}
        {...props}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        onClick={() => nudge(-1)}
        className={cn(
          edge,
          'left-0 justify-start rounded-l-lg bg-linear-to-r to-transparent pl-0.5',
          fade,
          more.left ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      >
        <ChevronLeft className="size-4" />
      </button>
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        onClick={() => nudge(1)}
        className={cn(
          edge,
          'right-0 justify-end rounded-r-lg bg-linear-to-l to-transparent pr-0.5',
          fade,
          more.right ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      >
        <ChevronRight className="size-4" />
      </button>
    </div>
  );
}

function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-1.5 py-0.5 text-sm font-medium pointer-coarse:px-3 pointer-coarse:text-[0.9375rem] whitespace-nowrap text-foreground/60 transition-all group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 has-data-[icon=inline-end]:pr-1 has-data-[icon=inline-start]:pl-1 dark:text-muted-foreground dark:hover:text-foreground group-data-[variant=default]/tabs-list:data-active:shadow-sm group-data-[variant=line]/tabs-list:data-active:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        'group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-active:bg-transparent dark:group-data-[variant=line]/tabs-list:data-active:border-transparent dark:group-data-[variant=line]/tabs-list:data-active:bg-transparent',
        'data-active:bg-card data-active:text-foreground data-active:shadow-sm dark:data-active:border-input dark:data-active:bg-input/30 dark:data-active:text-foreground',
        'after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-horizontal/tabs:after:inset-x-0 group-data-horizontal/tabs:after:bottom-[-5px] group-data-horizontal/tabs:after:h-0.5 group-data-vertical/tabs:after:inset-y-0 group-data-vertical/tabs:after:-right-1 group-data-vertical/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-active:after:opacity-100',
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn('flex-1 text-sm outline-none', className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants };
