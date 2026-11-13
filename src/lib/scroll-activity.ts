const timers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

/**
 * `onScroll` handler for `scroll-subtle` panels: marks the element as scrolling (shows the
 * scrollbar, e.g. on a touchpad without hovering) and clears it shortly after scrolling stops.
 */
export function onScrollActivity(event: React.UIEvent<HTMLElement>) {
  const el = event.currentTarget;
  el.dataset.scrolling = '';
  clearTimeout(timers.get(el));
  timers.set(
    el,
    setTimeout(() => delete el.dataset.scrolling, 900),
  );
}
