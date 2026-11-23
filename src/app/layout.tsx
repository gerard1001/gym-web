import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { Inter, Manrope } from 'next/font/google';

import { AccentLab } from '@/components/accent-lab';
import { Providers } from '@/components/providers/providers';
import { defaultLocale } from '@/i18n/config';
import { accentInitScript, sidebarInitScript, themeLabEnabled } from '@/lib/accent';
import { site } from '@/lib/site';

import './globals.css';

// Self-hosted at build time by next/font: no request to Google at runtime, no layout shift.
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: `%s · ${site.name}` },
  description: site.description,
  applicationName: site.name,
};

export const viewport: Viewport = {
  // lets env(safe-area-inset-*) report the iPhone home-indicator space (bottom bar, bottom sheets)
  viewportFit: 'cover',
  // Android: the keyboard shrinks the page instead of covering it, so bottom sheets sit above it
  interactiveWidget: 'resizes-content',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f6f3' },
    { media: '(prefers-color-scheme: dark)', color: '#12141a' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: next-themes sets the `dark` class before React hydrates.
    <html lang={defaultLocale} className={`${inter.variable} ${manrope.variable}`} suppressHydrationWarning>
      <head>
        {/* stored accent colour and sidebar state, applied before first paint */}
        <script dangerouslySetInnerHTML={{ __html: accentInitScript + sidebarInitScript }} />
      </head>
      <body className="min-h-dvh">
        <NextIntlClientProvider>
          <Providers>{children}</Providers>
          {themeLabEnabled ? <AccentLab /> : null}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
