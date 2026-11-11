import type messages from './messages/en.json';
import type { Locale } from './config';

// Type-safe message keys: t('home.title') autocompletes, typos fail typecheck.
declare module 'next-intl' {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof messages;
  }
}
