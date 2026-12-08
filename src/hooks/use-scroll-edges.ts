'use client';

import { type RefObject, useCallback, useEffect, useState } from 'react';

/**
 * For a row that scrolls sideways: whether there is more to see on either side (`start`, `end`),
 * kept up to date on scroll, resize and when items come and go, and `scroll(±1)` to move it by
 * most of its width. `ref` is on the scrolling element.
 */
export function useScrollEdges(ref: RefObject<HTMLElement | null>) {
  const [edges, setEdges] = useState({ start: false, end: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const start = el.scrollLeft > 1;
      const end = el.scrollLeft < el.scrollWidth - el.clientWidth - 1;
      setEdges((e) => (e.start === start && e.end === end ? e : { start, end }));
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    const resize = new ResizeObserver(update);
    resize.observe(el);
    // items arriving later (e.g. areas loading) change the width without resizing the row
    const items = new MutationObserver(update);
    items.observe(el, { childList: true, subtree: true, characterData: true });
    return () => {
      el.removeEventListener('scroll', update);
      resize.disconnect();
      items.disconnect();
    };
  }, [ref]);

  const scroll = useCallback(
    (dir: 1 | -1) => {
      const el = ref.current;
      if (!el) return;
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: still ? 'auto' : 'smooth' });
    },
    [ref],
  );

  return { ...edges, scroll };
}
