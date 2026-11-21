/**
 * MapLibre 6 runs its tile parsing in a web worker that it loads by URL. Bundlers (Turbopack)
 * don't emit that file, so we serve it from /public, versioned so it always matches the
 * installed maplibre-gl. Runs on `pnpm install` (postinstall) and again before every `pnpm build`:
 * hosts that restore node_modules from a cache (Vercel) may skip postinstall. Output is git-ignored.
 */
import { copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const pkgJson = require.resolve('maplibre-gl/package.json');
const { version } = JSON.parse(readFileSync(pkgJson, 'utf8'));

const vendorDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'vendor');
const target = join(vendorDir, `maplibre-gl@${version}`);

rmSync(vendorDir, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
copyFileSync(join(dirname(pkgJson), 'dist', 'maplibre-gl-worker.mjs'), join(target, 'maplibre-gl-worker.mjs'));
console.log(`maplibre-gl worker ${version} → public/vendor/maplibre-gl@${version}/`);
