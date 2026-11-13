/**
 * Teal & Tangerine is the chosen palette (on :root in src/styles/palettes.css). Two alternates are kept
 * so they can still be compared on /ui-kit. The hexes here only draw the preview cards.
 */
export const DEFAULT_PALETTE = 'teal';
export const PALETTE_IDS = ['sun', 'teal', 'sky'] as const;
export type PaletteId = (typeof PALETTE_IDS)[number];

export const PALETTE_STORAGE_KEY = 'gympin-palette';

export const PALETTES: {
  id: PaletteId;
  name: string;
  tag: string;
  preview: { brand: string; brandDeep: string; pop: string; ground: string; neutral: string };
  summary: string;
  pros: string[];
  cons: string[];
}[] = [
  {
    id: 'sun',
    name: 'Sky & Sun',
    tag: 'Alternative',
    preview: {
      brand: '#075b84',
      brandDeep: '#08273b',
      pop: '#fad201',
      ground: '#f1f4f6',
      neutral: '#57656e',
    },
    summary: 'Cerulean blue and sunflower yellow, a nod to the Rwandan flag. Warm, local and optimistic.',
    pros: [
      'Instantly local: a gym system that clearly belongs in Rwanda',
      'Yellow on deep blue is high-contrast and energetic',
      'Statuses stay distinct from the brand (no green, no red)',
    ],
    cons: [
      'Yellow is near the warning amber: keep it for buttons and highlights, never statuses',
      'Strong yellow fills need care; too many become noisy',
    ],
  },
  {
    id: 'teal',
    name: 'Teal & Tangerine',
    tag: 'Chosen',
    preview: {
      brand: '#165860',
      brandDeep: '#072327',
      pop: '#ff8a4c',
      ground: '#f1f4f5',
      neutral: '#596669',
    },
    summary: 'Deep teal for trust and structure, tangerine for energy and action.',
    pros: [
      'Teal keeps the calm but moves off the success green, so green always means active or paid',
      'Tangerine is teal’s complement: “Add member” and highlights pop, sporty without shouting',
      'Two clearly different chart series; warm colour works on marketing pages',
    ],
    cons: ['Orange sits near the warning amber: keep tangerine for fills and CTAs, never for status'],
  },
  {
    id: 'sky',
    name: 'Sky & Navy',
    tag: 'Alternative',
    preview: {
      brand: '#1b4675',
      brandDeep: '#0a1b2f',
      pop: '#38c6f8',
      ground: '#f1f4f8',
      neutral: '#586577',
    },
    summary: 'Deep navy for structure, bright sky blue for action. Fresh, open and very “software”.',
    pros: [
      'Blue is the most trusted colour for anything that handles money',
      'Nothing clashes with the green / amber / red statuses, so they read instantly',
      'Sky blue on navy looks great in dark mode',
    ],
    cons: [
      'Blue is what most business apps use, so it is less distinctive for a gym brand',
      'Sits close to the “info / starts soon” blue badge',
    ],
  },
];

const ALTERNATES = PALETTE_IDS.filter((id) => id !== DEFAULT_PALETTE);

/** Runs before first paint on full page loads so a previewed alternate doesn't flash. */
export const paletteInitScript = `try{var p=localStorage.getItem('${PALETTE_STORAGE_KEY}');if(${JSON.stringify(ALTERNATES)}.indexOf(p)>-1)document.documentElement.dataset.palette=p}catch(e){}`;
