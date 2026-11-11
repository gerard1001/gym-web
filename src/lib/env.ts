import 'server-only';

import { z } from 'zod';

/**
 * Server-only environment, validated once at startup so a missing or malformed
 * variable fails loudly instead of surfacing as a confusing runtime bug.
 * Browser-visible values must be NEXT_PUBLIC_* and live in `site.ts`.
 */
const schema = z.object({
  API_URL: z.string().url().default('http://localhost:4000'),
  ENABLE_UI_KIT: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
});

export const env = schema.parse({
  API_URL: process.env.API_URL,
  ENABLE_UI_KIT: process.env.ENABLE_UI_KIT,
});
