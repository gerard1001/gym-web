'use client';

import { useCallback, useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function read(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? '';
  } catch {
    return ''; // private mode / blocked storage
  }
}

/**
 * A small per-device preference (e.g. which branch this front-desk computer is at), kept in
 * localStorage. Renders '' on the server and before hydration, so markup always matches.
 */
export function useDeviceSetting(key: string): [string, (value: string) => void] {
  const subscribe = useCallback(
    (cb: () => void) => {
      listeners.add(cb);
      const onStorage = (e: StorageEvent) => e.key === key && cb();
      window.addEventListener('storage', onStorage);
      return () => {
        listeners.delete(cb);
        window.removeEventListener('storage', onStorage);
      };
    },
    [key],
  );
  const value = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => '',
  );
  const set = useCallback(
    (next: string) => {
      try {
        if (next) window.localStorage.setItem(key, next);
        else window.localStorage.removeItem(key);
      } catch {
        // storage unavailable: the choice lasts until reload
      }
      notify();
    },
    [key],
  );
  return [value, set];
}
