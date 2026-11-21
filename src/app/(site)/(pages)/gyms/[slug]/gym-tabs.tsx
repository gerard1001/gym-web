'use client';

import { parseAsString, useQueryState } from 'nuqs';
import { Suspense, useRef } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export type GymTab = { id: string; label: string; count?: number };

const useTab = () =>
  useQueryState('tab', parseAsString.withDefault('overview').withOptions({ scroll: false }));

/** Brings the tab bar back to the top of the screen when a tab is opened further down the page. */
function scrollToTabs() {
  const bar = document.getElementById('gym-tabs');
  if (bar && bar.getBoundingClientRect().top < 0) {
    bar.scrollIntoView({
      block: 'start',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }
}

/**
 * The gym page's sections as tabs on one page. Every panel is in the HTML (search engines and
 * no-JS visitors get it all); the open one is in the address (`?tab=prices`), so a link to a
 * tab opens on it. `aside` sits beside the panels on large screens, except where `wide`.
 */
export function GymTabs(props: {
  tabs: GymTab[];
  panels: Record<string, React.ReactNode>;
  aside: React.ReactNode;
  wide: string[];
  label: string;
}) {
  // the first paint, before the address is read: the overview
  return (
    <Suspense fallback={<TabsView {...props} active="overview" />}>
      <LiveTabs {...props} />
    </Suspense>
  );
}

function LiveTabs(props: Parameters<typeof GymTabs>[0]) {
  const [tab, setTab] = useTab();
  const active = props.tabs.some((t) => t.id === tab) ? tab : 'overview';
  return (
    <TabsView
      {...props}
      active={active}
      onSelect={(id) => {
        void setTab(id === 'overview' ? null : id);
        scrollToTabs();
      }}
    />
  );
}

function TabsView({
  tabs,
  panels,
  aside,
  wide,
  label,
  active,
  onSelect,
}: Parameters<typeof GymTabs>[0] & { active: string; onSelect?: (id: string) => void }) {
  const listRef = useRef<HTMLDivElement>(null);
  const isWide = wide.includes(active);
  const keyNav = (e: React.KeyboardEvent) => {
    const i = tabs.findIndex((t) => t.id === active);
    const next = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
    if (next === null || !onSelect) return;
    e.preventDefault();
    const t = tabs[(next + tabs.length) % tabs.length]!;
    onSelect(t.id);
    listRef.current?.querySelector<HTMLElement>(`[data-tab="${t.id}"]`)?.focus();
  };
  return (
    <>
      <div
        id="gym-tabs"
        className="sticky top-16 z-20 -mx-4 scroll-mt-16 border-b bg-background/95 backdrop-blur-md sm:-mx-6"
      >
        <div
          ref={listRef}
          role="tablist"
          aria-label={label}
          onKeyDown={keyNav}
          className="mx-auto scroll-row flex max-w-6xl gap-1 px-2 sm:px-4"
        >
          {tabs.map((t) => {
            const on = t.id === active;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`tab-${t.id}`}
                data-tab={t.id}
                aria-selected={on}
                aria-controls={`panel-${t.id}`}
                tabIndex={on ? 0 : -1}
                onClick={() => onSelect?.(t.id)}
                className={cn(
                  'flex h-12 shrink-0 items-center gap-1.5 px-3 text-body font-semibold whitespace-nowrap text-muted-foreground shadow-[inset_0_-3px_0_transparent] transition-[color,box-shadow] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  on && 'font-extrabold text-foreground shadow-[inset_0_-3px_0_var(--gym-accent)]',
                )}
              >
                {t.label}
                {t.count ? (
                  <span className="rounded-full bg-muted px-1.5 text-[0.6875rem] font-bold text-muted-foreground tabular-nums">
                    {t.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
      <div
        className={cn(
          'grid grid-cols-1 items-start gap-8 pt-6',
          !isWide && 'lg:grid-cols-[minmax(0,1fr)_22rem]',
        )}
      >
        <div className="min-w-0">
          {tabs.map((t) => (
            <section
              key={t.id}
              id={`panel-${t.id}`}
              role="tabpanel"
              aria-labelledby={`tab-${t.id}`}
              hidden={t.id !== active}
              className="[animation-duration:0.35s] motion-safe:animate-rise"
            >
              {panels[t.id]}
            </section>
          ))}
        </div>
        {/* phones: under the panel; large screens: beside it, following the scroll */}
        {isWide ? null : <aside className="space-y-4 lg:sticky lg:top-32">{aside}</aside>}
      </div>
    </>
  );
}

/** A link inside a panel ("All 5 plans →") that opens another tab. */
export function TabLink({
  tab,
  children,
  className,
}: {
  tab: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Suspense
      fallback={
        <a href={`?tab=${tab}`} className={className}>
          {children}
        </a>
      }
    >
      <LiveTabLink tab={tab} className={className}>
        {children}
      </LiveTabLink>
    </Suspense>
  );
}

function LiveTabLink({
  tab,
  children,
  className,
}: {
  tab: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [, setTab] = useTab();
  return (
    <a
      href={`?tab=${tab}`}
      className={className}
      onClick={(e) => {
        e.preventDefault();
        void setTab(tab);
        scrollToTabs();
      }}
    >
      {children}
    </a>
  );
}

/** Phones: the cheapest price and a button to the plans, always at the bottom of the screen. */
export function JoinBar({ caption, price, cta }: { caption: string; price: string; cta: string }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgb(0_0_0/0.06)] backdrop-blur-md lg:hidden">
      <span className="min-w-0 flex-1">
        <span className="block text-caption text-muted-foreground">{caption}</span>
        <span className="block text-title tabular-nums">{price}</span>
      </span>
      <Button
        asChild
        size="lg"
        className="h-12 bg-[var(--gym-accent)] text-white hover:bg-[var(--gym-accent)] hover:opacity-90"
      >
        <TabLink tab="prices">{cta}</TabLink>
      </Button>
    </div>
  );
}
