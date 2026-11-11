<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# GymDesk frontend: conventions

- **Server Components by default.** Add `'use client'` only on the leaf that needs state, effects or
  browser APIs. Anything reading the URL (`nuqs`, `useSearchParams`) or cookies renders inside `<Suspense>`
  (Cache Components is on).
- **Colours: tokens only.** Tailwind's default palette is disabled. Use semantic tokens (`bg-primary`,
  `bg-pop`, `text-muted-foreground`, `bg-success-soft text-success-soft-foreground`, ...) or the raw
  scales (`brand-*`, `pop-*`, `neutral-*`). Tokens live in `src/app/globals.css`, scales in
  `src/styles/palettes.css`.
- **Type scale:** `text-display`, `text-h1`–`text-h3`, `text-title`, `text-body`, `text-caption`, `overline`.
- **Status = colour + icon + word.** Use `MembershipStatusBadge` / `PaymentStatusBadge`, never a bare coloured dot.
- **Money** is integer minor units; render with `<Money>` or `formatMoney` (tabular digits).
- **No fetching in UI files.** Data access lives in feature modules; components only call hooks:
  ```
  src/features/<feature>/
    api.ts       raw requests via `api` (src/lib/api/client.ts), e.g. membersApi.list(query)
    keys.ts      query keys (no 'use client', so Server Components can seed the cache too)
    queries.ts   'use client': queryOptions(), useXxx() / useXxxMutation() hooks
    server.ts    (when needed) server-side reads via serverApi / publicApi, for Server Components
  ```
  Response types come from `@/shared` (`MeResponse`, `MemberListItem`, `Paginated<T>`, …; the backend
  checks them against its handlers). Only hand-write a `types.ts` for endpoints not covered there yet.
  Components import from `queries.ts` (or `server.ts` in Server Components), never `api.ts` or `fetch`.
  Mutations invalidate through the module's `xxxKeys`. List filters/sort/page live in the URL via `nuqs`.
- **Backend contract:** errors `{ code, message, fieldErrors? }` (`ApiError`), lists `{ items, total, page,
pageSize }` (`Paginated<T>`), mutations need `X-Requested-With` (the client adds it), payments need
  `idempotencyKey()`. A 401 anywhere redirects to `/sign-in?next=…` (query-client.ts).
- **Auth & routing:** `src/proxy.ts` sends cookie-less visitors of app routes to `/sign-in?next=`
  (add every new top-level app route to its `matcher`). `app/(app)/layout.tsx` is the real session
  gate (expired → sign-in, no gym → `/select-gym`) and seeds `useMe()`. Navigation lives in
  `src/components/app-shell/nav.ts`: give an item its `href` when its screen ships; until then it shows "Soon".
- **Strings:** app screens use next-intl (`src/i18n/messages/en.json`), never hard-coded English.
- **Latitude/longitude are never typed in:** use `<LocationPicker>` from `@/components/map`.
- **Forms:** react-hook-form + `zodResolver(schema from '@/shared')`, `applyServerErrors` for backend errors.
- **`src/shared` is copied from `../backend/src/shared`.** Don't edit it here; change the backend copy and re-copy.
- **shadcn components** live in `src/components/ui` and are ours to edit. Add new ones with
  `pnpm dlx shadcn@latest add <name>`, then make them import `cn` from `@/lib/utils`.
- The backend is developed in a separate Claude session (`backend-85`); ask it for API contracts.
- Before finishing: `pnpm check` (typecheck + lint + tests) and `pnpm build`.
