'use client';

import { Check, Palette, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, useSyncExternalStore } from 'react';

import { ACCENT_IDS, ACCENT_STORAGE_KEY, ACCENT_SWATCH, type AccentId, DEFAULT_ACCENT } from '@/lib/accent';
import { cn } from '@/lib/utils';

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-accent'] });
  return () => observer.disconnect();
}

const readAccent = (): AccentId =>
  (document.documentElement.dataset.accent as AccentId | undefined) ?? DEFAULT_ACCENT;

function setAccent(id: AccentId) {
  const root = document.documentElement;
  if (id === DEFAULT_ACCENT) delete root.dataset.accent;
  else root.dataset.accent = id;
  try {
    localStorage.setItem(ACCENT_STORAGE_KEY, id);
  } catch {
    // private mode: the choice just won't persist
  }
}

/**
 * Tries the site in another accent colour (buttons, links, focus, selected states, map pins).
 * Development only: a small round button in the bottom-right corner, on every page.
 */
export function AccentLab() {
  const t = useTranslations('accentLab');
  const [open, setOpen] = useState(false);
  const current = useSyncExternalStore<AccentId>(subscribe, readAccent, () => DEFAULT_ACCENT);
  return (
    <div className="fixed right-4 bottom-20 z-[60] lg:bottom-4 print:hidden">
      {open ? (
        <div
          role="dialog"
          aria-label={t('title')}
          className="w-64 rounded-2xl border bg-popover p-3 text-popover-foreground shadow-lg"
        >
          <div className="mb-2 flex items-center justify-between gap-2 px-1">
            <p className="text-sm font-semibold">{t('title')}</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t('close')}
              className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>
          <ul className="grid gap-1">
            {ACCENT_IDS.map((id) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => setAccent(id)}
                  aria-pressed={current === id}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-muted',
                    current === id && 'bg-muted font-semibold',
                  )}
                >
                  <span
                    aria-hidden
                    className="size-5 shrink-0 rounded-full ring-1 ring-black/10"
                    style={{ backgroundColor: ACCENT_SWATCH[id] }}
                  />
                  <span className="flex-1">
                    {t(`names.${id}`)}
                    {id === DEFAULT_ACCENT ? (
                      <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                        {t('recommended')}
                      </span>
                    ) : null}
                  </span>
                  {current === id ? <Check className="size-4" aria-hidden /> : null}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 px-1 text-xs text-muted-foreground">{t('hint')}</p>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t('open')}
          className="flex h-10 items-center gap-2 rounded-full border bg-popover pr-3.5 pl-2 text-sm font-semibold shadow-md hover:border-foreground/30"
        >
          <span
            aria-hidden
            className="grid size-6 place-items-center rounded-full text-white"
            style={{ backgroundColor: ACCENT_SWATCH[current] }}
          >
            <Palette className="size-3.5" />
          </span>
          {t('button')}
        </button>
      )}
    </div>
  );
}
