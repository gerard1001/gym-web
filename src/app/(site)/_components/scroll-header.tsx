'use client';

import { useEffect, useState } from 'react';

import { cn } from '@/lib/utils';

/** Pixels of scrolling before the floating bar gets its own background. */
const THRESHOLD = 64;

/**
 * The home page's top bar: floats over the hero with no background, border or shadow, and
 * becomes a solid dark bar once the visitor has scrolled a little.
 */
export function ScrollHeader({ children }: { children: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > THRESHOLD);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-30 border-b text-white transition-[background-color,border-color,backdrop-filter] duration-200',
        scrolled ? 'border-white/10 bg-brand-950/90 backdrop-blur-md' : 'border-transparent bg-transparent',
      )}
    >
      {children}
    </header>
  );
}
