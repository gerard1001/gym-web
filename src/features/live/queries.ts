'use client';

import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';

import { EVENT_TOPICS, type EventTopic, type LiveEventData, type LiveEventName } from '@/shared';

import { ALWAYS, TOPIC_QUERIES } from './topics';

/**
 * Live updates from GET /api/events (Server-Sent Events). Events carry only topic names; we mark
 * the matching queries stale and React Query refetches what is on screen.
 *
 * One stream per browser, not per tab: the tab holding a Web Lock opens the EventSource and relays
 * events to the other tabs over a BroadcastChannel. When it closes, another tab takes over.
 * (The backend allows 8 streams per session, and HTTP/1.1 browsers ~6 connections per origin.)
 */

type Relay = { name: LiveEventName; topics: EventTopic[] };

/** Development only: `[live]` lines in the browser console show the stream working. */
const debug = (...args: unknown[]) => {
  if (process.env.NODE_ENV !== 'production') console.debug('[live]', ...args);
};

/* Connected = an event arrived recently (pings come every 25 s), in this tab or relayed. */
const STALE_AFTER_MS = 40_000;
let lastSignal = 0;
let connected = false;
const listeners = new Set<() => void>();
function setConnected(next: boolean) {
  if (next === connected) return;
  connected = next;
  listeners.forEach((l) => l());
}
function signal() {
  lastSignal = Date.now();
  setConnected(true);
}

/** True while live events are arriving; false → fall back to polling. */
export function useLiveConnected() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => connected,
    () => false,
  );
}

function apply(qc: QueryClient, { name, topics }: Relay) {
  if (name === 'ping') return;
  if (name === 'ready' || name === 'resync') {
    // Changes may have been missed while disconnected: refresh whatever is on screen.
    void qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'portal' && q.queryKey[0] !== 'auth' });
    return;
  }
  if (name !== 'change') return;
  const keys = new Map<string, readonly unknown[]>();
  for (const t of topics) for (const k of TOPIC_QUERIES[t] ?? []) keys.set(JSON.stringify(k), k);
  for (const k of ALWAYS) keys.set(JSON.stringify(k), k);
  keys.forEach((queryKey) => void qc.invalidateQueries({ queryKey }));
}

function parse(data: string): EventTopic[] {
  try {
    const topics = (JSON.parse(data) as LiveEventData).topics ?? [];
    return topics.filter((t) => (EVENT_TOPICS as readonly string[]).includes(t));
  } catch {
    return [];
  }
}

/** Mount once, in the signed-in app shell. `scope` (the gym id) restarts the stream on a gym switch. */
export function useLiveUpdates(scope: string | undefined) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!scope || typeof EventSource === 'undefined') return;
    const channelName = `gympin.live.${scope}`;
    const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(channelName) : null;
    let ended = false;
    // Set by cleanup. The lock can be granted after cleanup ran (React mounts effects twice in
    // development), so a late `lead` must not open a stream nobody will close.
    let disposed = false;
    let source: EventSource | null = null;
    let releaseLock: (() => void) | null = null;

    const handle = (msg: Relay) => {
      if (msg.name !== 'ping') debug(msg.name, msg.topics);
      if (msg.name === 'ended') {
        ended = true;
        setConnected(false);
        source?.close();
        return;
      }
      signal();
      apply(qc, msg);
    };
    if (channel) channel.onmessage = (e: MessageEvent<Relay>) => handle(e.data);

    const lead = () =>
      new Promise<void>((resolve) => {
        releaseLock = resolve;
        if (ended || disposed) return resolve();
        debug('this tab opens the stream');
        source = new EventSource('/api/events', { withCredentials: true });
        const names: LiveEventName[] = ['ready', 'change', 'resync', 'ping', 'ended'];
        for (const name of names) {
          source.addEventListener(name, (e) => {
            const msg: Relay = { name, topics: parse((e as MessageEvent<string>).data) };
            if (disposed) return;
            handle(msg);
            channel?.postMessage(msg);
            if (name === 'ended') resolve();
          });
        }
        // EventSource retries by itself (retry: 5000); a 401/429 closes it for good.
        source.onerror = () => {
          debug('stream error, readyState', source?.readyState);
          setConnected(false);
          if (source?.readyState === EventSource.CLOSED) resolve();
        };
      });

    const abort = new AbortController();
    if (navigator.locks) {
      navigator.locks.request(channelName, { signal: abort.signal }, lead).catch(() => {});
    } else {
      void lead();
    }

    // Followers (and a silently dead stream) fall back to polling after a quiet spell.
    const watchdog = window.setInterval(() => {
      if (Date.now() - lastSignal > STALE_AFTER_MS) setConnected(false);
    }, 10_000);

    return () => {
      disposed = true;
      abort.abort();
      source?.close();
      releaseLock?.();
      channel?.close();
      window.clearInterval(watchdog);
      setConnected(false);
    };
  }, [qc, scope]);
}
