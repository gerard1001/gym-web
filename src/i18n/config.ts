/** English first; Kinyarwanda and French are planned (add messages/rw.json, messages/fr.json). */
export const locales = ['en', 'rw', 'fr'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';
