import type { Metadata } from 'next';

import { Card, CardContent } from '@/components/ui/card';

import { BrandShowcase } from './_components/brand-showcase';
import { Group, PageIntro, Section, Toc } from './_components/section';
import { PalettePicker, ScaleRow, SemanticTokens } from './_components/swatches';

export const metadata: Metadata = { title: 'Foundations' };

const TYPE_SCALE = [
  { cls: 'text-display', name: 'Display', spec: '40 / 44 · ExtraBold', sample: 'One calm system' },
  { cls: 'text-h1', name: 'H1', spec: '32 / 37 · ExtraBold', sample: 'Members' },
  { cls: 'text-h2', name: 'H2', spec: '24 / 30 · Bold', sample: 'Record a payment' },
  { cls: 'text-h3', name: 'H3', spec: '20 / 26 · Bold', sample: 'Membership history' },
  { cls: 'text-title', name: 'Title', spec: '17 / 24 · Bold', sample: 'Monthly Standard' },
  {
    cls: 'text-body',
    name: 'Body',
    spec: '15 / 23 · Regular',
    sample: 'Aline Uwase renewed Monthly Standard.',
  },
  {
    cls: 'text-caption text-muted-foreground',
    name: 'Caption',
    spec: '13 / 19',
    sample: 'Recorded by Divine · 10 Nov 2026, 08:14',
  },
  { cls: 'overline', name: 'Overline', spec: '12 · Bold · tracked', sample: 'Active members' },
] as const;

const WEIGHTS = [
  { cls: 'font-light', label: '300' },
  { cls: 'font-normal', label: '400' },
  { cls: 'font-semibold', label: '600' },
  { cls: 'font-bold', label: '700' },
  { cls: 'font-extrabold', label: '800' },
  { cls: 'font-black', label: '900' },
] as const;

const RADII = [
  { cls: 'rounded-md', label: 'md · 9px', use: 'small buttons, chips' },
  { cls: 'rounded-lg', label: 'lg · 12px', use: 'buttons, inputs' },
  { cls: 'rounded-xl', label: 'xl · 16px', use: 'tiles, toasts' },
  { cls: 'rounded-2xl', label: '2xl · 20px', use: 'cards' },
  { cls: 'rounded-full', label: 'full', use: 'badges, avatars' },
] as const;

const SHADOWS = [
  { cls: 'shadow-xs', label: 'xs', use: 'active tab' },
  { cls: 'shadow-sm', label: 'sm', use: 'sticky bars' },
  { cls: 'shadow-md', label: 'md', use: 'card hover' },
  { cls: 'shadow-lg', label: 'lg', use: 'popovers, toasts' },
] as const;

export default function FoundationsPage() {
  return (
    <>
      <PageIntro title="Foundations">
        Colour, type and shape: the tokens every screen is built from. Use the switchers in the header to
        compare palettes and try dark mode; everything on both pages follows.
      </PageIntro>
      <Toc
        items={[
          { id: 'brand', label: 'Logo' },
          { id: 'palette', label: 'Palette' },
          { id: 'scales', label: 'Colour scales' },
          { id: 'tokens', label: 'Semantic tokens' },
          { id: 'type', label: 'Typography' },
          { id: 'shape', label: 'Shape & space' },
        ]}
      />

      <Section
        id="brand"
        title="Logo"
        description="An open map pin holding a dumbbell whose bar is a heartbeat: find a gym, keep it alive. The wordmark uses Agrave Pro with a pop-coloured dot on the i. The master drawing is docs/design-refs/pinlogo-smooth.svg; colours come from the palette, so the mark follows the switcher above. Use Colour by default (on a dark page its dumbbell and ground ring turn white); the other variants cover dark, single-colour, quiet, tiny and app-icon uses."
      >
        <BrandShowcase />
      </Section>

      <Section
        id="palette"
        title="Palette"
        description="Teal & Tangerine is the chosen palette; the two alternates stay here for comparison. Each has the same structure: a deep brand colour for trust, a bright pop colour for energy, and neutrals tinted toward the brand. Swapping one is a single CSS block."
      >
        <PalettePicker />
      </Section>

      <Section
        id="scales"
        title="Colour scales"
        description="Raw 50–950 ramps. Reach for these for brand moments (hero, plan card, charts). For everything else, use the semantic tokens below."
      >
        <div className="space-y-10">
          <ScaleRow
            scale="brand"
            label="Brand"
            note="Primary buttons (700), links (600), dark surfaces (800–950), soft tints (50–100)."
            darkTextUntil={300}
          />
          <ScaleRow
            scale="pop"
            label="Pop"
            note="A fill, never body text on white: “Add member”, selected dates, highlights, charts. Text on it is brand-950."
            darkTextUntil={500}
          />
          <ScaleRow
            scale="neutral"
            label="Neutral"
            note="Ground (100), borders (200–300), muted text (600), body text (950). Tinted toward the brand hue."
            darkTextUntil={300}
          />
        </div>
      </Section>

      <Section
        id="tokens"
        title="Semantic tokens"
        description="What components actually use. Each one switches automatically in dark mode. Status colours stay the same across palettes and always come with an icon and a word."
      >
        <SemanticTokens />
      </Section>

      <Section
        id="type"
        title="Typography"
        description="Nunito Sans, a variable font self-hosted through next/font. Rounded terminals keep it friendly; heavy weights give headings and amounts their punch. Numbers in tables and amounts use tabular figures."
      >
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <Card>
            <CardContent className="divide-y">
              {TYPE_SCALE.map((t) => (
                <div
                  key={t.name}
                  className="flex flex-col gap-1 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-baseline sm:gap-6"
                >
                  <div className="w-32 shrink-0">
                    <p className="text-caption font-bold">{t.name}</p>
                    <p className="text-[0.6875rem] text-muted-foreground">{t.spec}</p>
                  </div>
                  <p className={`${t.cls} min-w-0 truncate`}>{t.sample}</p>
                </div>
              ))}
            </CardContent>
          </Card>
          <div className="space-y-6">
            <Card>
              <CardContent className="space-y-4">
                <p className="overline">Weights</p>
                <div className="grid grid-cols-3 gap-3">
                  {WEIGHTS.map((w) => (
                    <div key={w.label}>
                      <p className={`text-h2 ${w.cls}`}>Ag</p>
                      <p className="text-[0.6875rem] text-muted-foreground">{w.label}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            <Card className="bg-brand-950 text-white dark:bg-card">
              <CardContent className="space-y-1">
                <p className="text-overline text-pop-300 uppercase">Amounts</p>
                <p className="text-h1 tabular-nums">RWF 1,240,000</p>
                <p className="text-caption text-white/70 tabular-nums">
                  +250 788 412 903 · 10 Nov 2026 · 08:14
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </Section>

      <Section
        id="shape"
        title="Shape & space"
        description="A 4px spacing grid. One control height for buttons, inputs and selects so they line up: 40px with a mouse, 44px on touch screens."
      >
        <div className="grid gap-6 lg:grid-cols-3">
          <Group label="Radius">
            <div className="grid grid-cols-2 gap-3">
              {RADII.map((r) => (
                <div key={r.label} className="flex items-center gap-3">
                  <span
                    className={`size-12 shrink-0 border-2 border-brand-500 bg-brand-50 dark:bg-brand-950 ${r.cls}`}
                  />
                  <div className="leading-tight">
                    <p className="text-caption font-bold">{r.label}</p>
                    <p className="text-[0.6875rem] text-muted-foreground">{r.use}</p>
                  </div>
                </div>
              ))}
            </div>
          </Group>
          <Group label="Spacing (px)">
            <div className="space-y-1.5">
              {[4, 8, 12, 16, 24, 32, 48, 64].map((px) => (
                <div key={px} className="flex items-center gap-3">
                  <span className="w-6 text-right text-caption text-muted-foreground tabular-nums">{px}</span>
                  <span className="h-3 rounded-sm bg-pop-400" style={{ width: px * 2 }} />
                </div>
              ))}
            </div>
          </Group>
          <Group label="Elevation">
            <div className="grid grid-cols-2 gap-4">
              {SHADOWS.map((s) => (
                <div key={s.label} className={`rounded-xl bg-card p-3 ${s.cls}`}>
                  <p className="text-caption font-bold">{s.label}</p>
                  <p className="text-[0.6875rem] text-muted-foreground">{s.use}</p>
                </div>
              ))}
            </div>
          </Group>
        </div>
      </Section>
    </>
  );
}
