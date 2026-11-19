import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { Nunito_Sans } from 'next/font/google';

import { Providers } from '@/components/providers/providers';
import { defaultLocale } from '@/i18n/config';
import { site } from '@/lib/site';

import './globals.css';

// Self-hosted at build time by next/font: no request to Google at runtime, no layout shift.
const nunitoSans = Nunito_Sans({
  subsets: ['latin'],
  variable: '--font-nunito-sans',
  display: 'swap',
});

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
    { media: '(prefers-color-scheme: light)', color: '#f1f4f5' },
    { media: '(prefers-color-scheme: dark)', color: '#0d1416' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: next-themes sets the `dark` class before React hydrates.
    <html lang={defaultLocale} className={nunitoSans.variable} suppressHydrationWarning>
      <body className="min-h-dvh">
        <NextIntlClientProvider>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
