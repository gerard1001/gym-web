import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const API_URL = process.env.API_URL ?? 'http://localhost:4000';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=(self)' },
];

const nextConfig: NextConfig = {
  // Next 16 defaults: Cache Components (static shell + streamed dynamic parts) and partial prefetching.
  cacheComponents: true,
  partialPrefetching: true,
  // <Link href> and router.push() are type-checked against real routes.
  typedRoutes: true,
  poweredByHeader: false,
  // A self-contained server in .next/standalone (only the files it needs) for the Docker image.
  output: 'standalone',
  // A separate output folder for check builds (NEXT_DIST_DIR=.next-check pnpm build), so building
  // while `pnpm dev` runs never swaps files under the dev server.
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  // Dev only: let phones/laptops on the local network open the dev server by IP
  // (e.g. http://192.168.1.71:3100). Without this, Next refuses its dev scripts to them, so the page
  // shows but buttons and links do nothing. Has no effect on production builds.
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*', '172.*.*.*', '*.local'],

  // Logos, covers and member photos are served by the backend through the /api proxy.
  images: {
    localPatterns: [{ pathname: '/api/files/**' }, { pathname: '/api/public/gyms/*/logo' }],
  },

  // The browser only ever talks to this origin. /api is proxied to the NestJS backend,
  // so the session cookie is first-party and no CORS is needed.
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${API_URL}/api/:path*` }];
  },

  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },

  devIndicators: false,
};

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

export default withNextIntl(nextConfig);
