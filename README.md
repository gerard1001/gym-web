# GymPin frontend (Next.js)

```bash
cp .env.example .env.local
pnpm install
pnpm dev                 # http://localhost:3100  (matches the backend's WEB_ORIGIN)
```

Start the backend first (`../backend`). `/api/*` is proxied to it (`API_URL`), so the session cookie
is first-party and no CORS is needed.

**UI kit:** <http://localhost:3100/ui-kit> (foundations) and `/ui-kit/components`: every colour,
type style and component with dummy data, plus a palette switcher and dark-mode toggle. Hidden in
production unless `ENABLE_UI_KIT=true`.

## Stack

| Concern              | Choice                                                                                            | Where                                                           |
| -------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Framework            | Next.js 16 App Router, Turbopack, **Cache Components**, typed routes                              | `next.config.ts`                                                |
| UI                   | **shadcn/ui** (Radix primitives), components owned in-repo                                        | `src/components/ui`                                             |
| Styling              | Tailwind CSS 4, **tokens only** (default palette disabled)                                        | `src/app/globals.css`, `src/styles/palettes.css`                |
| Font                 | Nunito Sans for UI; local Agrave Pro Regular for the wordmark                                         | `src/app/layout.tsx`                                            |
| Server state         | **TanStack Query** (`queryOptions` factories, SSR-safe client)                                    | `src/lib/query`                                                 |
| URL state            | **nuqs**: filters, search, sort, page, tabs                                                       | components                                                      |
| Tables               | TanStack Table v9 (manual/server mode)                                                            | `src/app/ui-kit/_components/members-table.tsx` is the reference |
| Forms                | react-hook-form + Zod (schemas shared with the backend)                                           | `src/shared`, `src/lib/forms.ts`                                |
| i18n                 | next-intl, typed messages (English now; rw/fr planned)                                            | `src/i18n`                                                      |
| Theme                | next-themes (`class` strategy), light/dark/system                                                 | `src/components/providers`                                      |
| Toasts / sheets / ⌘K | sonner / vaul / cmdk (via shadcn)                                                                 |                                                                 |
| Maps                 | MapLibre GL (`@vis.gl/react-maplibre`) + OpenFreeMap tiles, Photon address search                 | `src/components/map`, `src/features/geo`                        |
| Quality              | ESLint (next core-web-vitals + TS), Prettier (+ Tailwind class sorting), Vitest + Testing Library |                                                                 |

## Scripts

`pnpm check` = typecheck + lint + tests · `pnpm build` · `pnpm format` · `pnpm test:watch`

## Layout

```
src/
  app/                 routes (Server Components by default)
    ui-kit/            design reference (dev only); _components, _lib are private folders
  components/
    ui/                shadcn primitives (edited to our tokens & sizes)
    providers/         client providers (theme, query, nuqs, tooltips, toaster)
    status-badge.tsx   membership/payment badges: colour + icon + word
    money.tsx, responsive-dialog.tsx, brand/
  hooks/               client hooks
  features/<name>/      data layer per domain: types.ts, api.ts (requests), queries.ts (hooks)
  i18n/                next-intl config + messages
  lib/                 api (client/server/errors), query client, env, format, forms, utils (cn)
  shared/              copied from ../backend/src/shared, do not edit here
  styles/palettes.css  brand colour scales
```

## Colours

Three scales per palette: `brand-*` (deep, trust: primary buttons, links, dark surfaces), `pop-*`
(bright fill: highlight buttons, selections, charts; never text on white) and `neutral-*`. Components
use semantic tokens on top (`primary`, `pop`, `muted`, `success-soft`, ...), which switch in dark mode.
Status colours are fixed across palettes and always come with an icon and a word.

Teal & Tangerine is the default on `:root` in `palettes.css`. Sky & Sun and Sky & Navy remain
available through the UI kit palette switcher. Unsuffixed brand downloads use Teal & Tangerine;
explicit `-teal`, `-sun`, and `-sky` files preserve every palette.

The browser favicon (`src/app/icon.svg`, also downloadable as `public/brand/favicon.svg`) has no
background and stays Tangerine in both light and dark browser themes. White, black, teal, and the
previous adaptive variant remain available in `public/brand/`. The favicon has a tightly fitted
square viewport so the drawing uses more of the tab icon's available space. App-icon
assets keep their rounded background for home screens and avatars. Regenerate all assets with
`scripts/generate-brand-assets.py`.

## Adding things

- **Data (no fetching in UI files):** add `src/features/<name>/api.ts` (requests via `api`), then
  `queries.ts` with keys, `queryOptions()` and `useXxx()` hooks. Components only call the hooks. See
  `src/features/auth` and `../docs/frontend-integration.md`.
- **Location fields:** never number inputs; use `<LocationPicker>` from `@/components/map`.
- **Form:** schema from `@/shared`, `useForm({ resolver: zodResolver(schema) })`, on error
  `applyServerErrors(err, setError)` and show `errors.root?.server?.message`.
- **Component:** `pnpm dlx shadcn@latest add <name>`, then switch its `cn` import to `@/lib/utils`.
