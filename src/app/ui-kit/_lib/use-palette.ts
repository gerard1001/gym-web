'use client';

import { useSyncExternalStore } from 'react';

import { DEFAULT_PALETTE, PALETTE_IDS, PALETTE_STORAGE_KEY, type PaletteId } from './palettes';

/** Re-render when <html>'s palette or theme class changes. */
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class', 'data-palette'],
  });
  return () => observer.disconnect();
}

const readPalette = (): PaletteId =>
  (document.documentElement.dataset.palette as PaletteId | undefined) ?? DEFAULT_PALETTE;

export function usePalette(): PaletteId {
  return useSyncExternalStore(subscribe, readPalette, () => DEFAULT_PALETTE);
}

export function setPalette(id: PaletteId) {
  const root = document.documentElement;
  if (id === DEFAULT_PALETTE) delete root.dataset.palette;
  else root.dataset.palette = id;
  try {
    localStorage.setItem(PALETTE_STORAGE_KEY, id);
  } catch {
    // private mode: the choice just won't persist
  }
}

/** Re-applies the stored palette after a client-side navigation into /ui-kit. */
export function restorePalette() {
  try {
    const stored = localStorage.getItem(PALETTE_STORAGE_KEY) as PaletteId | null;
    if (stored && PALETTE_IDS.includes(stored) && stored !== readPalette()) setPalette(stored);
  } catch {
    // ignore
  }
}

/** The resolved value of a CSS custom property on <html>, e.g. useCssVar('--brand-500') → "#258362". */
export function useCssVar(name: string) {
  return useSyncExternalStore(
    subscribe,
    () => getComputedStyle(document.documentElement).getPropertyValue(name).trim(),
    () => '',
  );
}
