import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Logo } from '@/components/brand/logo';
import { site } from '@/lib/site';

export function SiteFooter() {
  const t = useTranslations('site.footer');
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-[2fr_1fr_1fr] sm:px-6">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-sm text-body text-muted-foreground">{t('about')}</p>
        </div>
        <div className="space-y-2 text-body">
          <p className="overline">{t('members')}</p>
          <Link href="/gyms" className="block hover:text-link">
            {t('findGym')}
          </Link>
          <Link href="/gyms?near=me" className="block hover:text-link">
            {t('nearMe')}
          </Link>
        </div>
        <div className="space-y-2 text-body">
          <p className="overline">{t('gyms')}</p>
          <Link href="/register" className="block hover:text-link">
            {t('listGym')}
          </Link>
          <Link href="/sign-in" className="block hover:text-link">
            {t('signIn')}
          </Link>
          <Link href="/contact" className="block hover:text-link">
            {t('contact')}
          </Link>
        </div>
      </div>
      <p className="border-t px-4 py-4 text-center text-caption text-muted-foreground">
        {t('rights', { year: 2026, name: site.name })}
      </p>
    </footer>
  );
}
