import { getRequestConfig } from 'next-intl/server';

import { site } from '@/lib/site';

import { defaultLocale } from './config';

/**
 * No locale switching yet, so the locale is a constant and every page can stay static.
 * When rw/fr land, prefer locale-prefixed routes (app/[locale]/...) for the public site
 * (SEO + static rendering) over a cookie, which would make every page dynamic.
 */
export default getRequestConfig(async () => {
  const locale = defaultLocale;
  return {
    locale,
    timeZone: site.timeZone,
    messages: (await import(`./messages/${locale}.json`)).default,
  };
});
