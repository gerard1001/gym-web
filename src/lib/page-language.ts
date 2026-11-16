'use client';

import { useLocale } from 'next-intl';

import { isLanguage, type Language } from '@/shared';

/** The language this page is shown in, when GymPin speaks it (sent so emails match the page). */
export function usePageLanguage(): Language | undefined {
  const locale = useLocale();
  return isLanguage(locale) ? locale : undefined;
}
