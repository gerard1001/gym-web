'use client';

import { useSyncExternalStore } from 'react';

/**
 * Whether the desktop sidebar is collapsed to icons. Kept on <html data-sidebar="collapsed"> so the
 * layout (CSS `collapsed:` variant) is right before React runs; remembered in this browser.
 */
export const SIDEBAR_STORAGE_KEY = 'gympin-sidebar';

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-sidebar'] });
  return () => observer.disconnect();
}

const read = () => document.documentElement.dataset.sidebar === 'collapsed';

export function useSidebarCollapsed() {
  return useSyncExternalStore(subscribe, read, () => false);
}

export function toggleSidebar() {
  const root = document.documentElement;
  const next = !read();
  if (next) root.dataset.sidebar = 'collapsed';
  else delete root.dataset.sidebar;
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? 'collapsed' : 'open');
  } catch {
    // private mode: it just won't be remembered
  }
}
