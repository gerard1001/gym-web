/**
 * The accent colour of the quiet look (src/styles/palettes.css). Cobalt is the default; the others
 * can be tried with the colour switcher (development, or NEXT_PUBLIC_THEME_LAB=1), which stores the
 * choice in this browser only.
 */
export const DEFAULT_ACCENT: AccentId = 'cobalt';
export const ACCENT_IDS = ['cobalt', 'ink', 'emerald', 'gold', 'orange', 'sky'] as const;
export type AccentId = (typeof ACCENT_IDS)[number];

export const ACCENT_STORAGE_KEY = 'gympin-accent';

/** Only draws the swatches in the switcher; the real values live in palettes.css. */
export const ACCENT_SWATCH: Record<AccentId, string> = {
  cobalt: '#1e5bb8',
  ink: '#12141a',
  emerald: '#0f6b4a',
  gold: '#f0b820',
  orange: '#c2410c',
  sky: '#075e8a',
};

export const themeLabEnabled =
  process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_THEME_LAB === '1';

const OTHERS = ACCENT_IDS.filter((id) => id !== DEFAULT_ACCENT);

/** Runs before first paint, so a stored accent doesn't flash the default first. */
export const accentInitScript = `try{var a=localStorage.getItem('${ACCENT_STORAGE_KEY}');if(${JSON.stringify(OTHERS)}.indexOf(a)>-1)document.documentElement.dataset.accent=a}catch(e){}`;

/** The desktop sidebar's collapsed state (see components/app-shell/sidebar-state.ts), before first paint. */
export const sidebarInitScript = `try{if(localStorage.getItem('gympin-sidebar')==='collapsed')document.documentElement.dataset.sidebar='collapsed'}catch(e){}`;
