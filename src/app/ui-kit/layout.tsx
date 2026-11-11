import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { env } from '@/lib/env';

import { KitHeader } from './_components/kit-header';
import { paletteInitScript } from './_lib/palettes';

export const metadata: Metadata = {
  title: { default: 'UI kit', template: '%s · UI kit' },
  robots: { index: false, follow: false },
};

/** Internal design reference. Always on in development; in production only with ENABLE_UI_KIT=true. */
export default function UiKitLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === 'production' && !env.ENABLE_UI_KIT) notFound();

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: paletteInitScript }} />
      <KitHeader />
      <main className="mx-auto w-full max-w-6xl px-4 pt-8 pb-24 sm:px-6">{children}</main>
    </>
  );
}
